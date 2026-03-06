"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import BrainPointCloud from "./BrainPointCloud";

const SIZES: Record<string, number> = {
  small: 232,
  medium: 312,
  large: 392,
};

interface Brain3DProps {
  activeRegion?: string;
  size?: "small" | "medium" | "large";
}

function LoadingFallback() {
  return (
    <div
      className="flex items-center justify-center"
      style={{
        width: "100%",
        height: "100%",
        background: "radial-gradient(ellipse at center, rgba(138,91,255,0.15) 0%, transparent 70%)",
      }}
    >
      <span
        className="mono font-bold text-xs uppercase tracking-widest"
        style={{ color: "var(--retro-neon-cyan)", animation: "pulse-danger 1.5s infinite" }}
      >
        LOADING NEURAL MAP...
      </span>
    </div>
  );
}

export default function Brain3D({ activeRegion, size = "medium" }: Brain3DProps) {
  const px = SIZES[size];

  return (
    <div
      style={{
        width: px,
        height: px,
        position: "relative",
        margin: "0 auto",
      }}
    >
      {/* Canvas */}
      <Canvas
        camera={{ position: [0, 0, 0.5], fov: 50 }}
        style={{ width: "100%", height: "100%", background: "transparent" }}
        gl={{ alpha: true }}
      >
        <Suspense fallback={null}>
          <BrainPointCloud activeRegion={activeRegion} />
        </Suspense>
        <OrbitControls enableZoom={false} enablePan={false} />
      </Canvas>

      {/* Loading overlay (shows during Suspense) */}
      <Suspense fallback={<LoadingFallback />}>
        <div style={{ display: "none" }} />
      </Suspense>

      {/* Scanline overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          background:
            "repeating-linear-gradient(0deg, transparent 0px, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)",
          zIndex: 2,
        }}
      />

      {/* Frame corners */}
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 3 }}>
        {/* Top-left */}
        <span
          className="mono"
          style={{
            position: "absolute",
            top: 4,
            left: 6,
            fontSize: 10,
            opacity: 0.3,
            color: "var(--retro-neon-cyan)",
          }}
        >
          +
        </span>
        {/* Top-right */}
        <span
          className="mono"
          style={{
            position: "absolute",
            top: 4,
            right: 6,
            fontSize: 10,
            opacity: 0.3,
            color: "var(--retro-neon-cyan)",
          }}
        >
          +
        </span>
        {/* Bottom-left */}
        <span
          className="mono"
          style={{
            position: "absolute",
            bottom: 4,
            left: 6,
            fontSize: 10,
            opacity: 0.3,
            color: "var(--retro-neon-cyan)",
          }}
        >
          +
        </span>
        {/* Bottom-right */}
        <span
          className="mono"
          style={{
            position: "absolute",
            bottom: 4,
            right: 6,
            fontSize: 10,
            opacity: 0.3,
            color: "var(--retro-neon-cyan)",
          }}
        >
          +
        </span>
      </div>

      {/* Label */}
      <div
        style={{
          position: "absolute",
          bottom: 10,
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 4,
          pointerEvents: "none",
        }}
      >
        <span
          className="status-pill mono"
          style={{
            fontSize: 9,
            background: "rgba(0,0,0,0.6)",
            color: "var(--retro-neon-cyan)",
            border: "1px solid var(--border)",
            padding: "2px 8px",
            whiteSpace: "nowrap",
          }}
        >
          NEURAL SCAN ACTIVE
        </span>
      </div>
    </div>
  );
}
