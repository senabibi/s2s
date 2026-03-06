"use client";

import React, { useEffect, useRef, useState } from "react";
import type { TranscriptMessage } from "@/lib/types";
import EmotionCue from "@/components/ui/EmotionCue";

const MOCK_MESSAGES: TranscriptMessage[] = [
  {
    role: "ai",
    text: "Hey, I'm here. How are you feeling right now? Take a breath and share whatever's on your mind.",
    timestamp: Date.now() - 60000,
    emotionCue: undefined,
  },
  {
    role: "user",
    text: "I've been feeling pretty stressed about work. My mind won't stop racing.",
    timestamp: Date.now() - 50000,
    emotionCue: "tension rising",
  },
  {
    role: "ai",
    text: "That racing-mind feeling is really exhausting. I can hear that. Let's start by just noticing where you feel that in your body — is it your chest, your shoulders, somewhere else?",
    timestamp: Date.now() - 40000,
    emotionCue: undefined,
  },
  {
    role: "user",
    text: "Mostly my shoulders and chest.",
    timestamp: Date.now() - 30000,
  },
  {
    role: "ai",
    text: "Good noticing. That's your nervous system signaling it needs some help. I'm going to guide you through a short breathing exercise — it directly activates your prefrontal cortex, which helps turn down that stress response.",
    timestamp: Date.now() - 20000,
    emotionCue: "calming trend",
  },
];

interface ConversationPanelProps {
  transcript?: TranscriptMessage[];
  isStreaming?: boolean;
}

export default function ConversationPanel({
  transcript = MOCK_MESSAGES,
  isStreaming = false,
}: ConversationPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [whyOpen, setWhyOpen] = useState(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  function formatTime(ts: number) {
    return new Date(ts).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div
      className="session-conversation-panel"
      style={{ background: "var(--retro-surface)" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 border-b"
        style={{ borderColor: "var(--border)", borderWidth: "var(--border-width)", background: "var(--retro-surface)" }}
      >
        <h4 className="neon-text text-sm">CONVERSATION</h4>
        <button
          onClick={() => setWhyOpen((o) => !o)}
          className="nav-link text-xs"
          style={{ padding: "4px 10px" }}
        >
          {whyOpen ? "▲ Hide" : "▾ Why this?"}
        </button>
      </div>

      {/* Why disclosure drawer */}
      {whyOpen && (
        <div
          className="px-4 py-3 border-b slide-up text-xs font-medium opacity-70 leading-relaxed"
          style={{
            background: `color-mix(in srgb, var(--retro-neon-purple) 10%, var(--retro-surface))`,
            borderColor: "var(--border)",
            borderWidth: "var(--border-width)",
          }}
        >
          <strong className="font-black uppercase tracking-wide opacity-100">
            Why I&apos;m suggesting this:
          </strong>{" "}
          Your cortisol markers and breathing pattern suggest elevated amygdala activation. Box breathing
          activates the prefrontal cortex via vagal tone stimulation — this is the most
          evidence-backed intervention for acute stress.
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
        {transcript.map((msg, i) => (
          <div
            key={i}
            className={`flex flex-col gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-widest opacity-40">
                {msg.role === "ai" ? "◈ AI" : "You"}
              </span>
              <span className="text-xs opacity-30 mono">{formatTime(msg.timestamp)}</span>
              {msg.emotionCue && (
                <EmotionCue
                  text={msg.emotionCue}
                  direction={
                    msg.emotionCue.includes("rising") ? "rising" :
                    msg.emotionCue.includes("calm") ? "falling" : "stable"
                  }
                />
              )}
            </div>
            <div className={`chat-bubble ${msg.role === "ai" ? "chat-bubble-ai" : "chat-bubble-user"}`}>
              {msg.text}
            </div>
          </div>
        ))}

        {isStreaming && (
          <div className="flex flex-col gap-1 items-start">
            <span className="text-xs font-black uppercase tracking-widest opacity-40">◈ AI</span>
            <div className="chat-bubble chat-bubble-ai flex items-center gap-1">
              <span className="animate-pulse">●</span>
              <span className="animate-pulse delay-75">●</span>
              <span className="animate-pulse delay-150">●</span>
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
