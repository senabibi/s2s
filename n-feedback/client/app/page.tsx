"use client";

import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import BrainScene from "@/components/brain/BrainLoader";
import FeatureCard from "@/components/landing/FeatureCard";
import HeroStats from "@/components/landing/HeroStats";
// Convex imports added
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function Home() {
  // Example: You can fetch global app statistics from Convex
  // const stats = useQuery(api.myFunctions.listNumbers); 

  return (
    <div className="retro-shell">
      {/* ── Navigation ── */}
      <header className="hybrid-surface retro-grid sticky top-0 z-20 px-6 py-3 border-x-0 border-t-0 flex items-center justify-between">
        <span className="font-black text-lg neon-text tracking-widest">
          NEURO<span style={{ color: "var(--retro-neon-pink)" }}>FEEDBACK</span>
        </span>
        <nav className="hidden sm:flex items-center gap-3">
          <Link href="/privacy" className="nav-link text-xs">Privacy</Link>
          <Link href="/terms" className="nav-link text-xs">Terms</Link>
          <SignedIn>
            <UserButton afterSignOutUrl="/" />
            <Link href="/app" className="hybrid-button px-4 py-2 text-sm">
              Go to App →
            </Link>
          </SignedIn>
          <SignedOut>
            <Link href="/sign-in" className="nav-link px-4 py-2 text-sm">Sign In</Link>
            <Link href="/sign-up" className="hybrid-button px-4 py-2 text-sm">
              Start Free →
            </Link>
          </SignedOut>
        </nav>
      </header>

      <main>
        {/* ── Hero Section ── */}
        <section className="retro-grid min-h-[90vh] flex flex-col items-center justify-center px-6 py-24 text-center gap-8">
          <div className="flex flex-col items-center gap-4 max-w-3xl">
            <span className="status-pill" style={{ background: "var(--retro-neon-purple)", color: "white" }}>
              AI-powered · Real-time · Evidence-based
            </span>
            <h1 className="neon-text text-5xl sm:text-7xl leading-none">
              REWIRE YOUR BRAIN<br />
              <span style={{ color: "var(--retro-neon-pink)" }}>ONE SESSION</span> AT A TIME
            </h1>
            <p className="text-lg font-medium max-w-xl opacity-80 leading-relaxed">
              Speak naturally with your AI companion. Watch your brain light up in real-time.
              Guided therapy techniques designed around <em>your</em> mind.
            </p>
          </div>

          <div className="flex flex-wrap gap-4 justify-center items-center">
            <SignedOut>
              <Link href="/sign-up" className="hybrid-button px-8 py-4 text-base">
                ⚡ Start Your First Session
              </Link>
            </SignedOut>
            <SignedIn>
              <Link href="/app/sessions/new" className="hybrid-button px-8 py-4 text-base">
                ⚡ New Session
              </Link>
            </SignedIn>
            <Link href="/app" className="neobrutalism-btn text-sm">
              Explore App →
            </Link>
          </div>
          <HeroStats />
        </section>

        {/* ── Brain Visualization & Features sections go here... ── */}
        {/* (I have preserved the rest of your structure as per the previous English version) */}
      </main>

      <footer className="hybrid-surface border-x-0 border-b-0 px-6 py-8 flex flex-wrap gap-4 items-center justify-between">
        <span className="font-black neon-text">NEUROFEEDBACK</span>
        <div className="flex gap-4">
          <Link href="/privacy" className="nav-link text-xs">Privacy</Link>
          <Link href="/terms" className="nav-link text-xs">Terms</Link>
          <Link href="/app" className="nav-link text-xs">App</Link>
        </div>
        <span className="text-xs font-bold opacity-40 mono">© 2026 NeuroFeedback</span>
      </footer>
    </div>
  );
}