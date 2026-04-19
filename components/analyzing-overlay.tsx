"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const STATUS_MESSAGES = [
  "SCANNING THREADS",
  "ANALYZING SILHOUETTE",
  "EVALUATING DRIP COEFFICIENT",
  "CONSULTING FASHION ORACLE",
  "CROSS-REFERENCING VIBE DATABASE",
  "CALCULATING FIT SCORE",
  "PROCESSING AESTHETIC DATA",
  "RENDERING JUDGMENT",
];

interface AnalyzingOverlayProps {
  onComplete: () => void;
}

export function AnalyzingOverlay({ onComplete }: AnalyzingOverlayProps) {
  const [messageIndex, setMessageIndex] = useState(0);
  const [dots, setDots] = useState("");

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((i) => (i + 1) % STATUS_MESSAGES.length);
    }, 800);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((d) => (d.length >= 3 ? "" : d + "."));
    }, 300);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(onComplete, 3200);
    return () => clearTimeout(timeout);
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-[25] flex items-center justify-center"
    >
      {/* Semi-transparent backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* Horizontal scan sweep */}
      <div
        className="absolute left-0 w-full h-0.5 scan-sweep z-10"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(239,68,68,0.5), transparent)",
        }}
      />

      {/* Processing HUD */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className="relative z-10 flex flex-col items-center gap-6 max-w-sm"
      >
        <h2 className="font-[var(--font-pixel)] text-lg text-primary">
          ANALYZING
        </h2>

        <div className="space-y-2 w-full">
          {STATUS_MESSAGES.slice(0, messageIndex + 1)
            .slice(-5)
            .map((msg, i, arr) => (
              <motion.div
                key={msg}
                initial={{ opacity: 0, x: -10 }}
                animate={{
                  opacity: i === arr.length - 1 ? 1 : 0.3,
                  x: 0,
                }}
                className="flex items-center gap-3"
              >
                <span className="text-primary text-xs">
                  {i < arr.length - 1 ? "■" : "▸"}
                </span>
                <span className="font-mono text-[10px] text-foreground/80 uppercase tracking-wider">
                  {msg}
                  {i === arr.length - 1 ? dots : ""}
                </span>
              </motion.div>
            ))}
        </div>

        {/* Progress bar */}
        <div className="w-64 h-1 bg-white/10 overflow-hidden">
          <motion.div
            className="h-full bg-primary"
            initial={{ width: "0%" }}
            animate={{ width: "100%" }}
            transition={{ duration: 3, ease: "linear" }}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
