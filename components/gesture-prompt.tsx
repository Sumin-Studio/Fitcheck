"use client";

import { motion } from "framer-motion";
import type { GestureState } from "@/lib/types";

interface GesturePromptProps {
  gestureState: GestureState;
  holdProgress: number;
  onFallbackCapture: () => void;
  poseReady: boolean;
}

export function GesturePrompt({
  gestureState,
  holdProgress,
  onFallbackCapture,
  poseReady,
}: GesturePromptProps) {
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - holdProgress);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      className="fixed bottom-16 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-3"
    >
      {/* Progress ring */}
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg
          className="absolute inset-0 -rotate-90"
          viewBox="0 0 100 100"
        >
          {/* Background ring */}
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="rgba(239,68,68,0.15)"
            strokeWidth="2"
          />
          {/* Progress ring */}
          {gestureState === "holding" && (
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#ef4444"
              strokeWidth="3"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-all duration-100"
            />
          )}
        </svg>

        {/* Center icon / state */}
        <div className="relative z-10 flex flex-col items-center">
          {gestureState === "idle" && (
            <span className="font-mono text-2xl text-foreground/30">✌</span>
          )}
          {gestureState === "detecting" && (
            <span className="font-mono text-2xl text-primary/60">✌</span>
          )}
          {gestureState === "holding" && (
            <motion.span
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ repeat: Infinity, duration: 0.8 }}
              className="font-mono text-2xl text-primary"
            >
              ✌
            </motion.span>
          )}
          {gestureState === "triggered" && (
            <motion.span
              initial={{ scale: 1 }}
              animate={{ scale: [1, 1.3, 0] }}
              transition={{ duration: 0.4 }}
              className="font-mono text-2xl text-primary"
            >
              ✌
            </motion.span>
          )}
        </div>
      </div>

      {/* Status text */}
      <div className="text-center">
        {gestureState === "idle" && !poseReady && (
          <p className="font-mono text-[9px] text-foreground/30 uppercase tracking-wider">
            Initializing scanner...
          </p>
        )}
        {gestureState === "idle" && poseReady && (
          <p className="font-mono text-[9px] text-foreground/40 uppercase tracking-wider">
            Peace sign to scan
          </p>
        )}
        {gestureState === "detecting" && (
          <p className="font-mono text-[9px] text-primary/60 uppercase tracking-wider">
            Subject detected
          </p>
        )}
        {gestureState === "holding" && (
          <p className="font-mono text-[9px] text-primary uppercase tracking-wider">
            Hold still...
          </p>
        )}
        {gestureState === "triggered" && (
          <p className="font-[var(--font-pixel)] text-[8px] text-primary uppercase tracking-wider">
            SCANNING
          </p>
        )}
      </div>

      {/* Fallback tap button */}
      <button
        onClick={onFallbackCapture}
        className="font-mono text-[8px] text-foreground/25 hover:text-foreground/50 transition-colors uppercase tracking-wider pointer-events-auto"
      >
        or tap to scan
      </button>
    </motion.div>
  );
}
