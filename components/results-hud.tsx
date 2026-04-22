"use client";

import {
  useState,
  useCallback,
  useEffect,
  useRef,
} from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Square, Volume2 } from "lucide-react";
import type { AnalysisResult, RankTier } from "@/lib/types";
import { RANK_TIERS } from "@/lib/types";
import { buildResultsNarration } from "@/lib/results-narration";

interface ResultsHudProps {
  result: AnalysisResult;
  onRetry: () => void;
  resumeFromPreview?: boolean;
}

const SEGMENTS = 20;

type NarrationState = "idle" | "speaking" | "complete" | "unsupported";

function SegmentBar({ score, delay }: { score: number; delay: number }) {
  const filled = Math.round((score / 100) * SEGMENTS);
  return (
    <div className="flex gap-[2px]">
      {Array.from({ length: SEGMENTS }, (_, i) => (
        <motion.div
          key={i}
          className={`h-8 flex-1 ${i < filled ? "bg-white" : "bg-transparent"}`}
          initial={{ opacity: i < filled ? 0 : 1 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay / 1000 + 1 + i * 0.025, duration: 0.05 }}
        />
      ))}
    </div>
  );
}

function ScoreCounter({
  score,
  delay,
  onComplete,
  instant = false,
}: {
  score: number;
  delay: number;
  onComplete: () => void;
  instant?: boolean;
}) {
  const [phase, setPhase] = useState<"waiting" | "counting" | "locked">(
    instant ? "locked" : "waiting"
  );
  const [display, setDisplay] = useState(instant ? score : 0);

  useEffect(() => {
    if (instant) return;
    const timeout = setTimeout(() => setPhase("counting"), delay);
    return () => clearTimeout(timeout);
  }, [delay, instant]);

  useEffect(() => {
    if (phase !== "counting") return;

    const start = Date.now();
    const duration = 1000;
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      if (elapsed >= duration) {
        clearInterval(interval);
        setDisplay(score);
        setPhase("locked");
        setTimeout(onComplete, 200);
        return;
      }

      const progress = elapsed / duration;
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
        phase === "counting" ? "flicker text-primary" : "text-foreground"
      }`}
    >
      {String(display).padStart(2, "0")}
    </span>
  );
}

export function ResultsHud({
  result,
  onRetry,
  resumeFromPreview = false,
}: ResultsHudProps) {
  const narration = buildResultsNarration(result);
  const narrationRunRef = useRef(0);
  const [revealedCount, setRevealedCount] = useState(
    resumeFromPreview ? result.categories.length : 0
  );
  const [showRank, setShowRank] = useState(resumeFromPreview);
  const [showRetry, setShowRetry] = useState(resumeFromPreview);
  const [narrationState, setNarrationState] =
    useState<NarrationState>("idle");

  const handleCategoryComplete = useCallback(() => {
    setRevealedCount((count) => {
      const next = count + 1;
      if (next >= result.categories.length) {
        setTimeout(() => setShowRank(true), 500);
        setTimeout(() => setShowRetry(true), 2000);
      }
      return next;
    });
  }, [result.categories.length]);

  const categoryDelay = (index: number) => index * 1600;
  const rank = result.overallRank as RankTier;
  const tier = RANK_TIERS[rank];

  const stopNarration = useCallback(() => {
    narrationRunRef.current += 1;

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
  }, []);

  const playNarration = useCallback(() => {
    narrationRunRef.current += 1;
    const runId = narrationRunRef.current;

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setNarrationState("unsupported");
      return;
    }

    const synthesis = window.speechSynthesis;
    const voices = synthesis.getVoices();
    const voice =
      voices.find((candidate) =>
        [
          "Natasha",
          "Aria",
          "Samantha",
          "Karen",
          "Google US English",
        ].some((name) => candidate.name.includes(name))
      ) ??
      voices.find((candidate) => candidate.lang.startsWith("en-AU")) ??
      voices.find((candidate) => candidate.lang.startsWith("en-US")) ??
      voices.find((candidate) => candidate.lang.startsWith("en")) ??
      null;

    synthesis.cancel();
    setNarrationState("speaking");
    const utterance = new SpeechSynthesisUtterance(narration.summary);
    utterance.rate = 1.08;
    utterance.pitch = 1.18;
    utterance.volume = 1;

    if (voice) {
      utterance.voice = voice;
    }

    utterance.onend = () => {
      if (narrationRunRef.current !== runId) return;
      setNarrationState("complete");
    };

    utterance.onerror = () => {
      if (narrationRunRef.current !== runId) return;
      setNarrationState("complete");
    };

    synthesis.speak(utterance);
  }, [narration.summary]);

  useEffect(() => {
    if (!showRank) {
      return;
    }

    const timeout = window.setTimeout(
      () => playNarration(),
      resumeFromPreview ? 220 : 520
    );

    return () => {
      window.clearTimeout(timeout);
      stopNarration();
      setNarrationState("idle");
    };
  }, [playNarration, resumeFromPreview, showRank, stopNarration]);

  const handleReplayNarration = useCallback(() => {
    playNarration();
  }, [playNarration]);

  const handleStopNarration = useCallback(() => {
    stopNarration();
    setNarrationState("idle");
  }, [stopNarration]);

  return (
    <motion.div
      initial={resumeFromPreview ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: resumeFromPreview ? 0.16 : 0.3 }}
      className="pointer-events-none fixed inset-0 z-30"
    >
      <div className="absolute right-8 top-24 bottom-8 flex w-[25rem] flex-col gap-4 overflow-y-auto">
        <div className="p-5">
          <div className="flex flex-col gap-3">
            {result.categories.map((category, index) => (
              <motion.div
                key={category.key}
                initial={resumeFromPreview ? false : { opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: categoryDelay(index) / 1000 }}
                className="w-full"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="inline-block bg-[#0035e8]/70 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.22em] text-white">
                    {category.label}
                  </span>
                  <ScoreCounter
                    score={category.score}
                    delay={categoryDelay(index)}
                    onComplete={handleCategoryComplete}
                    instant={resumeFromPreview}
                  />
                </div>
                <SegmentBar
                  score={category.score}
                  delay={resumeFromPreview ? 0 : categoryDelay(index)}
                />
              </motion.div>
            ))}
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-col gap-4">
            {result.categories.map((category, index) => {
              if (index >= revealedCount) return null;

              return (
                <motion.div
                  key={category.key}
                  initial={resumeFromPreview ? false : { opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="flex flex-col gap-1"
                >
                  <span className="inline-block bg-[#0035e8]/70 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.28em] text-white">
                    {category.label}
                  </span>
                  <p className="font-mono text-[10px] leading-relaxed text-foreground/92">
                    &ldquo;{category.commentary}&rdquo;
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          {showRank && (
            <motion.div
              initial={
                resumeFromPreview
                  ? false
                  : { opacity: 0, y: 14, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.98 }}
              className="p-5"
            >
              <div className="flex flex-col items-center gap-2 p-2 text-center">
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="font-[var(--font-pixel)] text-[8px] uppercase tracking-[0.34em] text-foreground/42"
                >
                  Overall Rank
                </motion.p>

                <motion.div
                  initial={{ scale: 0.6, opacity: 0 }}
                  animate={{ scale: [0.6, 1.08, 1], opacity: 1 }}
                  transition={{ duration: 0.55, times: [0, 0.65, 1] }}
                  className="relative leading-none"
                >

                  <span
                    className="relative font-[var(--font-pixel)] text-[11rem]"
                    style={{ color: tier.color }}
                  >
                    {rank}
                  </span>
                </motion.div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.35 }}
                  className="font-mono text-[11px] uppercase tracking-[0.4em]"
                  style={{ color: tier.color }}
                >
                  {tier.label}
                </motion.p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showRetry && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="pointer-events-auto absolute bottom-5 left-5"
        >
          <motion.button
            onClick={onRetry}
            whileTap={{ scale: 0.97 }}
            className="border border-foreground/14 bg-white/4 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-foreground/88 transition-colors hover:bg-white/10"
          >
            CHECK AGAIN
          </motion.button>
        </motion.div>
      )}

      <AnimatePresence>
        {showRank && (
          <motion.div
            initial={
              resumeFromPreview ? false : { opacity: 0, y: 26, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.98 }}
            transition={{ duration: resumeFromPreview ? 0.18 : 0.35 }}
            className="pointer-events-auto absolute bottom-5 left-1/2 w-[min(44rem,calc(100vw-1.5rem))] -translate-x-1/2 px-2 sm:px-0"
          >
            <motion.div
              animate={{ opacity: narrationState === "speaking" ? 1 : 0.75 }}
              className="border border-foreground/10 bg-white/4 px-3 py-2.5"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-block bg-[#0035e8]/70 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.22em] text-white">
                  {narration.label}
                </span>
                <button
                  type="button"
                  onClick={
                    narrationState === "speaking"
                      ? handleStopNarration
                      : handleReplayNarration
                  }
                  className="inline-flex items-center gap-2 border border-foreground/14 bg-white/4 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-foreground/88 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-45"
                  disabled={narrationState === "unsupported"}
                >
                  {narrationState === "speaking" ? (
                    <Square className="h-3 w-3 fill-current" />
                  ) : (
                    <Volume2 className="h-3 w-3" />
                  )}
                  {narrationState === "speaking" ? "Stop" : "Replay"}
                </button>
              </div>
              <p className="font-mono text-[10px] leading-relaxed text-foreground/92">
                {narration.summary}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
