"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { RefObject } from "react";
import type { GestureRecognizer } from "@mediapipe/tasks-vision";
import type { GestureState } from "@/lib/types";
import { getGestureRecognizer } from "@/lib/mediapipe";
import { isVictoryGesture } from "@/lib/gesture";

const HOLD_DURATION = 1500; // ms to hold peace sign

interface UseGestureDetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  onTriggered: () => void;
}

export function useGestureDetection({
  videoRef,
  enabled,
  onTriggered,
}: UseGestureDetectionOptions) {
  const recognizerRef = useRef<GestureRecognizer | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(-1);
  const frameCountRef = useRef(0);

  const [gestureState, setGestureState] = useState<GestureState>("idle");
  const [holdProgress, setHoldProgress] = useState(0);
  const [ready, setReady] = useState(false);

  const holdStartRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const detect = useCallback(() => {
    const video = videoRef.current;
    const recognizer = recognizerRef.current;

    if (!video || !recognizer || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detect);
      return;
    }

    // Run gesture detection every 3rd frame (~10fps)
    frameCountRef.current++;
    if (frameCountRef.current % 3 !== 0) {
      // Still update hold progress on non-detection frames
      if (holdStartRef.current !== null && !triggeredRef.current) {
        const elapsed = performance.now() - holdStartRef.current;
        const progress = Math.min(1, elapsed / HOLD_DURATION);
        setHoldProgress(progress);

        if (progress >= 1) {
          triggeredRef.current = true;
          setGestureState("triggered");
          setHoldProgress(1);
          onTriggered();
          return; // Stop the loop after trigger
        }
      }
      rafRef.current = requestAnimationFrame(detect);
      return;
    }

    const now = performance.now();
    if (now <= lastTimeRef.current) {
      rafRef.current = requestAnimationFrame(detect);
      return;
    }
    lastTimeRef.current = now;

    try {
      const result = recognizer.recognizeForVideo(video, now);
      const victory = isVictoryGesture(result);

      if (victory) {
        if (holdStartRef.current === null) {
          // Just detected — start holding
          holdStartRef.current = now;
          setGestureState("holding");
          setHoldProgress(0);
        } else if (!triggeredRef.current) {
          // Continuing hold
          const elapsed = now - holdStartRef.current;
          const progress = Math.min(1, elapsed / HOLD_DURATION);
          setHoldProgress(progress);

          if (progress >= 1) {
            triggeredRef.current = true;
            setGestureState("triggered");
            setHoldProgress(1);
            onTriggered();
            return; // Stop the loop
          }
        }
      } else {
        // Gesture broken or not detected
        if (holdStartRef.current !== null && !triggeredRef.current) {
          holdStartRef.current = null;
          setGestureState("idle");
          setHoldProgress(0);
        }
      }
    } catch {
      // Skip frame on error
    }

    if (!triggeredRef.current) {
      rafRef.current = requestAnimationFrame(detect);
    }
  }, [videoRef, onTriggered]);

  // Reset when re-enabled
  const reset = useCallback(() => {
    triggeredRef.current = false;
    holdStartRef.current = null;
    setGestureState("idle");
    setHoldProgress(0);
    lastTimeRef.current = -1;
    frameCountRef.current = 0;

    if (recognizerRef.current && enabled) {
      rafRef.current = requestAnimationFrame(detect);
    }
  }, [enabled, detect]);

  useEffect(() => {
    if (!enabled) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let cancelled = false;

    async function init() {
      try {
        const recognizer = await getGestureRecognizer();
        if (cancelled) return;
        recognizerRef.current = recognizer;
        setReady(true);
        triggeredRef.current = false;
        holdStartRef.current = null;
        rafRef.current = requestAnimationFrame(detect);
      } catch (err) {
        console.warn("GestureRecognizer failed to load:", err);
      }
    }

    init();

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [enabled, detect]);

  return { gestureState, holdProgress, ready, reset };
}
