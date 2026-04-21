"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { AnalysisResult, RankTier } from "@/lib/types";
import { RANK_TIERS } from "@/lib/types";

const RESULT_REVEAL_DURATION = 560;
const CATEGORY_PLACEHOLDERS = [
  { key: "looks", label: "LOOKS RATING" },
  { key: "fit", label: "FIT RATING" },
  { key: "environment", label: "ENVIRONMENT RATING" },
] as const;
const SEGMENTS = 20;

interface AnalyzingOverlayProps {
  result: AnalysisResult | null;
  onComplete: () => void;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

function useTypewriter(text: string, progress: number) {
  return useMemo(() => {
    const count = Math.floor(text.length * progress);
    return text.slice(0, count);
  }, [progress, text]);
}

function LoadingScore({
  score,
  loading,
}: {
  score: number;
  loading: boolean;
}) {
  return (
    <span
      className={`font-[var(--font-pixel)] text-sm tabular-nums ${
        loading ? "flicker text-primary" : "text-foreground"
      }`}
    >
      {loading ? "--" : String(score).padStart(2, "0")}
    </span>
  );
}

function BreakdownLine({
  label,
  commentary,
  active,
}: {
  label: string;
  commentary: string;
  active: number;
}) {
  const typed = useTypewriter(commentary, active);

  return (
    <motion.div
      initial={{ opacity: 0, x: 10 }}
      animate={{ opacity: active > 0 ? 1 : 0.38, x: 0 }}
      className="flex flex-col gap-1"
    >
      <span className="inline-block bg-[#0035e8]/70 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.28em] text-white">
        {label}
      </span>
      <p className="min-h-[2.6rem] font-mono text-[10px] leading-relaxed text-foreground/92">
        &ldquo;{typed}
        {active < 1 ? <span className="blink-cursor" /> : ""}&rdquo;
      </p>
    </motion.div>
  );
}

function LoadingSegmentBar({ index }: { index: number }) {
  return (
    <div className="flex gap-[2px]">
      {Array.from({ length: SEGMENTS }, (_, segmentIndex) => (
        <motion.div
          key={segmentIndex}
          className="h-8 flex-1 bg-white/10"
          animate={{
            opacity: [0.16, 1, 0.16],
            scaleY: [0.86, 1, 0.86],
          }}
          transition={{
            duration: 0.95,
            ease: "easeInOut",
            repeat: Infinity,
            delay: index * 0.18 + segmentIndex * 0.045,
          }}
        />
      ))}
    </div>
  );
}

function ResultSegmentBar({
  score,
  revealProgress,
}: {
  score: number;
  revealProgress: number;
}) {
  const filled = Math.round(
    (score / 100) * SEGMENTS * easeOutCubic(revealProgress)
  );

  return (
    <div className="flex gap-[2px]">
      {Array.from({ length: SEGMENTS }, (_, segmentIndex) => (
        <motion.div
          key={segmentIndex}
          className="h-8 flex-1"
          initial={false}
          animate={{
            backgroundColor:
              segmentIndex < filled ? "rgba(255,255,255,1)" : "rgba(255,255,255,0)",
            opacity: segmentIndex < filled ? 1 : 0.24,
            scaleY: 1,
          }}
          transition={{
            duration: 0.18,
            ease: "easeOut",
            delay: segmentIndex * 0.012,
          }}
        />
      ))}
    </div>
  );
}

export function AnalyzingOverlay({
  result,
  onComplete,
}: AnalyzingOverlayProps) {
  const [loadingTick, setLoadingTick] = useState(0);
  const [revealProgress, setRevealProgress] = useState(0);
  const completedRef = useRef(false);
  const revealStartedRef = useRef(false);
  const revealFrameRef = useRef<number | null>(null);

  const readyToReveal = result !== null;
  const loadingDots = ".".repeat(loadingTick % 4).padEnd(3, " ");
  const easedReveal = easeOutCubic(revealProgress);
  const overallScore = result ? Math.round(result.overallScore * easedReveal) : 0;
  const rank = (result?.overallRank ?? "D") as RankTier;
  const tier = RANK_TIERS[rank];
  const rankDisplay = readyToReveal && revealProgress >= 0.7 ? rank : "--";
  const rankLabel = readyToReveal && revealProgress >= 0.62 ? tier.label : "LOADING";

  useEffect(() => {
    if (readyToReveal) {
      return;
    }

    const interval = window.setInterval(() => {
      setLoadingTick((tick) => tick + 1);
    }, 260);

    return () => window.clearInterval(interval);
  }, [readyToReveal]);

  useEffect(() => {
    if (!readyToReveal || revealStartedRef.current) {
      return;
    }

    revealFrameRef.current = window.requestAnimationFrame((startAt) => {
      revealStartedRef.current = true;

      const tick = (now: number) => {
        const nextProgress = clamp(
          (now - startAt) / RESULT_REVEAL_DURATION,
          0,
          1
        );

        setRevealProgress(nextProgress);

        if (nextProgress < 1) {
          revealFrameRef.current = window.requestAnimationFrame(tick);
        }
      };

      tick(startAt);
    });

    return () => {
      if (revealFrameRef.current !== null) {
        window.cancelAnimationFrame(revealFrameRef.current);
      }
    };
  }, [readyToReveal]);

  useEffect(() => {
    if (revealProgress < 1 || completedRef.current) {
      return;
    }

    completedRef.current = true;
    const timeout = window.setTimeout(onComplete, 40);
    return () => window.clearTimeout(timeout);
  }, [onComplete, revealProgress]);

  useEffect(() => {
    return () => {
      if (revealFrameRef.current !== null) {
        window.cancelAnimationFrame(revealFrameRef.current);
      }
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="pointer-events-none fixed inset-0 z-[25]"
    >
      <div className="absolute right-8 top-24 bottom-8 flex w-[25rem] flex-col gap-4 overflow-y-auto">
        <div className="p-5">
          <div className="flex flex-col gap-3">
            {CATEGORY_PLACEHOLDERS.map((placeholder, index) => {
              const liveCategory = result?.categories[index];
              const displayScore =
                readyToReveal && liveCategory
                  ? Math.round(liveCategory.score * easedReveal)
                  : 0;

              return (
                <motion.div
                  key={placeholder.key}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.06 }}
                  className="w-full"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-block bg-[#0035e8]/70 px-1.5 py-0.5 font-mono text-[7px] uppercase tracking-[0.22em] text-white">
                      {placeholder.label}
                    </span>
                    <LoadingScore score={displayScore} loading={!readyToReveal} />
                  </div>

                  {readyToReveal && liveCategory ? (
                    <ResultSegmentBar
                      score={liveCategory.score}
                      revealProgress={revealProgress}
                    />
                  ) : (
                    <LoadingSegmentBar index={index} />
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="p-5">
          <div className="flex flex-col gap-4">
            {CATEGORY_PLACEHOLDERS.map((placeholder, index) => {
              const liveCategory = result?.categories[index];
              const textProgress = readyToReveal
                ? clamp((revealProgress - 0.22) / 0.78, 0, 1)
                : 1;

              return (
                <BreakdownLine
                  key={placeholder.key}
                  label={placeholder.label}
                  commentary={
                    readyToReveal && liveCategory
                      ? liveCategory.commentary
                      : `Loading analysis${loadingDots}`
                  }
                  active={textProgress}
                />
              );
            })}
          </div>
        </div>

        <AnimatePresence>
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            className="p-5"
          >
            <div className="flex flex-col items-start gap-3">
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="font-[var(--font-pixel)] text-[8px] uppercase tracking-[0.34em] text-foreground/42"
              >
                Overall Rank
              </motion.p>

              <div className="flex items-end gap-4">
                <motion.div
                  animate={{
                    scale:
                      readyToReveal && revealProgress >= 0.7
                        ? [1.08, 1.18, 1]
                        : [1, 1.04, 1],
                    rotate:
                      readyToReveal && revealProgress >= 0.7
                        ? [-3, 1, 0]
                        : [0, -2, 0],
                    opacity: 1,
                  }}
                  transition={{
                    duration:
                      readyToReveal && revealProgress >= 0.7 ? 0.3 : 0.18,
                    repeat: readyToReveal && revealProgress >= 0.7 ? 0 : Infinity,
                    repeatType: "loop",
                  }}
                  className="relative"
                >
                  <div
                    className="absolute inset-0 scale-150 rounded-full blur-3xl opacity-40"
                    style={{
                      backgroundColor:
                        readyToReveal && revealProgress >= 0.7
                          ? tier.color
                          : "#ffffff",
                    }}
                  />
                  <span
                    className={`relative font-[var(--font-pixel)] text-7xl ${
                      readyToReveal && revealProgress >= 0.7 ? "" : "flicker"
                    }`}
                    style={{
                      color:
                        readyToReveal && revealProgress >= 0.7
                          ? tier.color
                          : "#ffffff",
                    }}
                  >
                    {rankDisplay}
                  </span>
                </motion.div>

                <div className="flex flex-col gap-2">
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity:
                        readyToReveal && revealProgress >= 0.62 ? 1 : 0.45,
                    }}
                    className="font-[var(--font-pixel)] text-[8px] tracking-[0.24em]"
                    style={{ color: tier.color }}
                  >
                    {rankLabel}
                  </motion.p>

                  <motion.p
                    className="rounded-full border border-white/14 bg-white/8 px-4 py-1 font-mono text-[8px] uppercase tracking-[0.26em] text-primary/76"
                    animate={{
                      opacity: readyToReveal ? 0.72 + revealProgress * 0.28 : 0.72,
                    }}
                  >
                    Score {readyToReveal ? String(overallScore).padStart(2, "0") : "--"}
                  </motion.p>
                </div>
              </div>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{
                  opacity: readyToReveal && revealProgress >= 0.46 ? 1 : 0.42,
                }}
                className="max-w-xs font-mono text-[10px] text-foreground/54"
              >
                {readyToReveal
                  ? result?.overallSummary
                  : `Loading result${loadingDots}`}
              </motion.p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
