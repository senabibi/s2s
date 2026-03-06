"use client";

import React, { useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { useSessionState } from "./_components/useSessionState";
import BrainPanel from "./_components/BrainPanel";
import ConversationPanel from "./_components/ConversationPanel";
import SessionControls from "./_components/SessionControls";
import ExerciseStepView from "./_components/ExerciseStepView";
import Modal from "@/components/ui/Modal";
import { MOCK_EXERCISES, type BrainRegion } from "@/lib/types";

const BRAIN_REGIONS: BrainRegion[] = [
  "prefrontal", "amygdala", "hippocampus", "anterior_cingulate", "insula"
];

const GROUNDING_EXERCISE = MOCK_EXERCISES.find((e) => e.category === "grounding")!;

export default function SessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const router = useRouter();
  const [stateVal, actions] = useSessionState();
  const [mode, setMode] = useState<"talk" | "exercise">("talk");
  const [showExercise, setShowExercise] = useState(false);
  const [currentExercise, setCurrentExercise] = useState<typeof MOCK_EXERCISES[0] | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [regionHistory] = useState<{ region: string; timestamp: number }[]>(() => [
    { region: "amygdala", timestamp: Date.now() - 60000 },
    { region: "prefrontal", timestamp: Date.now() - 30000 },
  ]);

  // Convex hooks
  const session = useQuery(
    api.sessions.get,
    sessionId ? { sessionId: sessionId as Id<"sessions"> } : "skip"
  );
  const updateStatus = useMutation(api.sessions.updateStatus);
  const activateBrainRegionMutation = useMutation(api.sessions.activateBrainRegion);
  const addMessage = useMutation(api.sessions.addMessage);

  // Simulate region cycling during active session + persist to Convex
  React.useEffect(() => {
    if (stateVal.status !== "responding" && stateVal.status !== "listening") return;
    const id = setInterval(() => {
      const r = BRAIN_REGIONS[Math.floor(Math.random() * BRAIN_REGIONS.length)];
      actions.activateRegion(r);
      if (sessionId) {
        void activateBrainRegionMutation({
          sessionId: sessionId as Id<"sessions">,
          region: r,
          intensity: Math.random() * 0.5 + 0.5,
        }).catch(() => {});
      }
    }, 3000);
    return () => clearInterval(id);
  }, [stateVal.status, actions, sessionId, activateBrainRegionMutation]);

  const handleToggleMic = useCallback(() => {
    if (stateVal.status === "listening") {
      actions.stopListening();
      // simulate processing → responding
      setTimeout(() => actions.setResponding(), 800);
      setTimeout(() => actions.activateRegion("prefrontal"), 1200);
      // Log user turn to Convex
      if (sessionId) {
        void addMessage({
          sessionId: sessionId as Id<"sessions">,
          role: "user",
          text: "[voice input]",
        }).catch(() => {});
      }
    } else {
      actions.startListening();
    }
  }, [stateVal.status, actions, sessionId, addMessage]);

  const handleSwitchMode = () => {
    if (mode === "talk") {
      setMode("exercise");
      setCurrentExercise(MOCK_EXERCISES[0]);
      setShowExercise(true);
      actions.setExerciseStep();
    } else {
      setMode("talk");
      setShowExercise(false);
      actions.setResponding();
    }
  };

  const handleGround = () => {
    setCurrentExercise(GROUNDING_EXERCISE);
    setShowExercise(true);
    actions.setExerciseStep();
  };

  const handleEnd = useCallback(() => {
    actions.complete("calmer");
    if (sessionId) {
      void updateStatus({
        sessionId: sessionId as Id<"sessions">,
        status: "completed",
        outcome: "calmer",
      }).catch(() => {});
    }
    setShowSummary(true);
  }, [actions, sessionId, updateStatus]);

  const handleExerciseComplete = () => {
    setShowExercise(false);
    setCurrentExercise(null);
    actions.setResponding();
  };

  return (
    <>
      {/* Session top bar */}
      <div
        className="hybrid-surface border-x-0 border-t-0 px-4 py-2 flex items-center justify-between gap-4"
        style={{ background: "var(--retro-surface)", position: "sticky", top: 0, zIndex: 5 }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push("/app/sessions")}
            className="nav-link text-xs"
          >
            ← Sessions
          </button>
          {session && (
            <span className="mono text-xs font-bold opacity-40 hidden sm:block">
              {session.mode?.toUpperCase()}
              {session.techniqueUsed ? ` · ${session.techniqueUsed}` : ""}
            </span>
          )}
        </div>
        <span className="font-black text-xs neon-text tracking-widest hidden sm:block">
          NEUROFEEDBACK SESSION
        </span>
        <span className={`state-badge state-${stateVal.status}`} style={{ fontSize: 10 }}>
          {stateVal.status}
        </span>
      </div>

      {/* Cockpit layout */}
      <div className="session-cockpit">
        {/* Brain Panel — left */}
        <BrainPanel
          activeRegion={stateVal.activeRegion}
          regionHistory={regionHistory}
        />

        {/* Conversation Panel — right */}
        <div
          className="session-conversation-panel flex flex-col"
          style={{ background: "var(--retro-surface)" }}
        >
          <ConversationPanel
            isStreaming={stateVal.status === "processing"}
          />

          {/* Exercise overlay in conversation panel */}
          {showExercise && currentExercise && (
            <div
              className="p-4 border-t"
              style={{ borderColor: "var(--border)", borderWidth: "var(--border-width)" }}
            >
              <ExerciseStepView
                name={currentExercise.name}
                steps={currentExercise.steps}
                onComplete={handleExerciseComplete}
              />
            </div>
          )}
        </div>

        {/* Controls bar — bottom */}
        <SessionControls
          status={stateVal.status}
          onToggleMic={handleToggleMic}
          onSwitchMode={handleSwitchMode}
          onPause={actions.pause}
          onEnd={handleEnd}
          onGround={handleGround}
          mode={mode}
        />
      </div>

      {/* Session summary modal */}
      <Modal
        open={showSummary}
        onClose={() => { setShowSummary(false); router.push("/app/sessions"); }}
        title="SESSION COMPLETE"
      >
        <div className="flex flex-col gap-4">
          <div className="result-success flex flex-col gap-2">
            <p className="font-black text-lg">✓ Session ended</p>
            <p className="text-sm font-medium">
              Outcome: <strong>calmer</strong> · Duration: ~10 minutes
            </p>
          </div>
          <p className="text-sm font-medium opacity-70 leading-relaxed">
            Your prefrontal cortex was most active during this session, a great sign of
            effective emotional regulation. Brain regions: Prefrontal Cortex, Amygdala.
          </p>
          <div className="flex gap-3 flex-wrap">
            <button
              onClick={() => { setShowSummary(false); router.push("/app/sessions/new"); }}
              className="hybrid-button px-4 py-2 text-sm flex-1"
            >
              New Session →
            </button>
            <button
              onClick={() => { setShowSummary(false); router.push("/app/insights"); }}
              className="neobrutalism-btn text-sm px-4 py-2"
            >
              View Insights
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
