"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { AnalysisResult, RankTier } from "@/lib/types";
import { RANK_TIERS } from "@/lib/types";

interface ResultsHudProps {
  result: AnalysisResult;
  onRetry: () => void;
}

function ScoreCounter({
  score,
  delay,
  onComplete,
}: {
  score: number;
  delay: number;
  onComplete: () => void;
}) {
  const [phase, setPhase] = useState<"waiting" | "counting" | "locked">(
    "waiting"
  );
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setPhase("counting"), delay);
    return () => clearTimeout(t);
  }, [delay]);

  useEffect(() => {
    if (phase !== "counting") return;
    const start = Date.now();
    const dur = 1000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed >= dur) {
        clearInterval(interval);
        setDisplay(score);
        setPhase("locked");
        setTimeout(onComplete, 200);
        return;
      }
      const progress = elapsed / dur;
      const range = Math.max(5, Math.floor(50 * (1 - progress)));
      const base = Math.floor(
        score * progress + Math.random() * 100 * (1 - progress)
      );
      setDisplay(
        Math.min(
          99,
          Math.max(0, base + Math.floor(Math.random() * range - range / 2))
        )
      );
    }, 50);
    return () => clearInterval(interval);
  }, [phase, score, onComplete]);

  if (phase === "waiting") return null;

  return (
    <span
      className={`font-[var(--font-pixel)] text-sm tabular-nums ${
        phase === "counting" ? "text-primary flicker" : "text-foreground"
      }`}
    >
      {String(display).padStart(2, "0")}
    </span>
  );
}

export function ResultsHud({ result, onRetry }: ResultsHudProps) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [showRank, setShowRank] = useState(false);
  const [showRetry, setShowRetry] = useState(false);

  const handleCategoryComplete = useCallback(() => {
    setRevealedCount((c) => {
      const next = c + 1;
      if (next >= result.categories.length) {
        setTimeout(() => setShowRank(true), 500);
        setTimeout(() => setShowRetry(true), 2000);
      }
      return next;
    });
  }, [result.categories.length]);

  const categoryDelay = (i: number) => i * 1600;
  const rank = result.overallRank as RankTier;
  const tier = RANK_TIERS[rank];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3 }}
      className="fixed inset-0 z-30 pointer-events-none"
    >
      {/* Left side: category scores as stacked stat readouts */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 flex flex-col gap-3">
        {result.categories.map((cat, i) => (
          <motion.div
            key={cat.key}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: categoryDelay(i) / 1000 }}
            className="flex flex-col gap-1"
          >
            <div className="flex items-center gap-2">
              <span className="font-mono text-[8px] text-primary/70 uppercase tracking-wider w-20">
                {cat.label}
              </span>
              <ScoreCounter
                score={cat.score}
                delay={categoryDelay(i)}
                onComplete={handleCategoryComplete}
              />
            </div>
            {/* Mini bar */}
            <div className="w-28 h-0.5 bg-white/10 overflow-hidden">
              <motion.div
                className="h-full bg-primary/80"
                initial={{ width: "0%" }}
                animate={{ width: `${cat.score}%` }}
                transition={{
                  delay: categoryDelay(i) / 1000 + 1,
                  duration: 0.4,
                }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Right side: commentary */}
      <div className="absolute right-24 top-1/2 -translate-y-1/2 flex flex-col gap-4 max-w-xs">
        {result.categories.map((cat, i) => {
          if (i >= revealedCount) return null;
          return (
            <motion.div
              key={cat.key}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex flex-col gap-0.5"
            >
              <span className="font-mono text-[7px] text-primary/50 uppercase">
                {cat.label}
              </span>
              <p className="font-mono text-[10px] text-foreground/60 leading-relaxed">
                &ldquo;{cat.commentary}&rdquo;
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Center: rank reveal */}
      <AnimatePresence>
        {showRank && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3"
          >
            {/* Brief flash backdrop */}
            <motion.div
              initial={{ opacity: 0.3 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 1.5 }}
              className="absolute inset-0 bg-black/30"
            />

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="font-[var(--font-pixel)] text-[8px] text-foreground/40 tracking-[0.3em] uppercase relative z-10"
            >
              Overall Rank
            </motion.p>

            <motion.div
              initial={{ scale: 0, rotate: -15, opacity: 0 }}
              animate={{
                scale: [0, 1.4, 1],
                rotate: [-15, 3, 0],
                opacity: 1,
              }}
              transition={{ duration: 0.5, times: [0, 0.6, 1] }}
              className="relative z-10"
            >
              <div
                className="absolute inset-0 blur-3xl opacity-30 rounded-full scale-150"
                style={{ backgroundColor: tier.color }}
              />
              <span
                className="font-[var(--font-pixel)] text-7xl relative"
                style={{ color: tier.color }}
              >
                {rank}
              </span>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="font-[var(--font-pixel)] text-[8px] tracking-[0.2em] relative z-10"
              style={{ color: tier.color }}
            >
              {tier.label}
            </motion.p>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
              className="font-mono text-[10px] text-foreground/50 text-center max-w-xs relative z-10"
            >
              {result.overallSummary}
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Retry button */}
      {showRetry && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-12 left-1/2 -translate-x-1/2 pointer-events-auto"
        >
          <motion.button
            onClick={onRetry}
            className="font-[var(--font-pixel)] text-[10px] text-primary border border-primary px-6 py-3 hover:bg-primary/10 transition-colors bg-black/40 backdrop-blur-sm"
            whileTap={{ scale: 0.95 }}
          >
            CHECK AGAIN
          </motion.button>
        </motion.div>
      )}
    </motion.div>
  );
}
