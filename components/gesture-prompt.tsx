"use client";

import { motion } from "framer-motion";
import type { GestureState } from "@/lib/types";

interface GesturePromptProps {
  gestureState: GestureState;
  holdProgress: number;
  onFallbackCapture: () => void;
  poseReady: boolean;
}

function PeaceIcon({ state }: { state: GestureState }) {
  const active = state === "detecting" || state === "holding" || state === "triggered";
  const color = active ? "#0035e8" : "rgba(255,255,255,0.42)";

  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="9" stroke={color} strokeWidth="1.8" />
      <line x1="10" y1="1" x2="10" y2="19" stroke={color} strokeWidth="1.8" />
      <line x1="10" y1="10" x2="3.6" y2="16.4" stroke={color} strokeWidth="1.8" />
      <line x1="10" y1="10" x2="16.4" y2="16.4" stroke={color} strokeWidth="1.8" />
    </svg>
  );
}

export function GesturePrompt({
  gestureState,
  holdProgress,
  onFallbackCapture,
  poseReady,
}: GesturePromptProps) {
  const labelColor =
    gestureState === "idle"
      ? "text-foreground/54"
      : gestureState === "detecting"
        ? "text-primary/72"
        : "text-primary";

  const label =
    gestureState === "triggered"
      ? "Scanning"
      : gestureState === "holding"
        ? "Hold still..."
        : gestureState === "detecting"
          ? "Subject detected"
          : poseReady
            ? "Peace sign to scan"
            : "Initializing scanner...";

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className="fixed top-24 right-6 z-20 w-56"
    >
      <div className="relative flex flex-col gap-3 border border-white/16 bg-black/30 p-3 backdrop-blur-sm">
      <div className="flex items-center gap-2">
        <PeaceIcon state={gestureState} />
        <span className={`font-mono text-[12px] uppercase tracking-[0.18em] ${labelColor}`}>
          {label}
        </span>
      </div>

      <div className="flex gap-[2px]">
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className={`h-2 flex-1 transition-colors duration-75 ${
              i < Math.round(holdProgress * 12) ? "bg-white" : "bg-transparent"
            }`}
          />
        ))}
      </div>

      <button
        onClick={onFallbackCapture}
        className="pointer-events-auto self-start font-mono text-[10px] uppercase tracking-[0.18em] text-foreground/26 transition-colors hover:text-foreground/52"
      >
        or tap to scan
      </button>
      </div>
    </motion.div>
  );
}
