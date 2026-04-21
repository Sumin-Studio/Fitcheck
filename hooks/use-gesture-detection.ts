"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { RefObject } from "react";
import type {
  GestureRecognizer,
  NormalizedLandmark,
} from "@mediapipe/tasks-vision";
import type { GestureState } from "@/lib/types";
import { getGestureRecognizer } from "@/lib/mediapipe";
import { isVictoryGesture } from "@/lib/gesture";

const HOLD_DURATION = 1500;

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
  const holdStartRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const [gestureState, setGestureState] = useState<GestureState>("idle");
  const [holdProgress, setHoldProgress] = useState(0);
  const [handLandmarks, setHandLandmarks] = useState<NormalizedLandmark[][]>(
    []
  );
  const [ready, setReady] = useState(false);

  const reset = useCallback(() => {
    triggeredRef.current = false;
    holdStartRef.current = null;
    lastTimeRef.current = -1;
    frameCountRef.current = 0;
    setGestureState("idle");
    setHoldProgress(0);
    setHandLandmarks([]);
  }, []);

  useEffect(() => {
    if (!enabled) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }

    let cancelled = false;

    function detect() {
      const video = videoRef.current;
      const recognizer = recognizerRef.current;

      if (!video || !recognizer || video.readyState < 2) {
        rafRef.current = requestAnimationFrame(detect);
        return;
      }

      frameCountRef.current++;
      if (frameCountRef.current % 3 !== 0) {
        if (holdStartRef.current !== null && !triggeredRef.current) {
          const elapsed = performance.now() - holdStartRef.current;
          const progress = Math.min(1, elapsed / HOLD_DURATION);
          setHoldProgress(progress);

          if (progress >= 1) {
            triggeredRef.current = true;
            setGestureState("triggered");
            setHoldProgress(1);
            rafRef.current = null;
            onTriggered();
            return;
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
        const detectedHands = result.landmarks ?? [];
        const victory = isVictoryGesture(result);

        setHandLandmarks(detectedHands);

        if (victory) {
          if (holdStartRef.current === null) {
            holdStartRef.current = now;
            setGestureState("holding");
            setHoldProgress(0);
          } else if (!triggeredRef.current) {
            const elapsed = now - holdStartRef.current;
            const progress = Math.min(1, elapsed / HOLD_DURATION);
            setHoldProgress(progress);
            setGestureState("holding");

            if (progress >= 1) {
              triggeredRef.current = true;
              setGestureState("triggered");
              setHoldProgress(1);
              rafRef.current = null;
              onTriggered();
              return;
            }
          }
        } else {
          if (holdStartRef.current !== null && !triggeredRef.current) {
            holdStartRef.current = null;
            setHoldProgress(0);
          }

          setGestureState(detectedHands.length > 0 ? "detecting" : "idle");
        }
      } catch {
        // Skip invalid frames and continue the loop.
      }

      if (!triggeredRef.current) {
        rafRef.current = requestAnimationFrame(detect);
      }
    }

    async function init() {
      try {
        const recognizer = await getGestureRecognizer();
        if (cancelled) return;
        recognizerRef.current = recognizer;
        setReady(true);
        triggeredRef.current = false;
        holdStartRef.current = null;
        rafRef.current = requestAnimationFrame(detect);
      } catch (error) {
        console.warn("GestureRecognizer failed to load:", error);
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
  }, [enabled, onTriggered, videoRef]);

  return {
    gestureState: enabled ? gestureState : "idle",
    holdProgress: enabled ? holdProgress : 0,
    handLandmarks: enabled ? handLandmarks : [],
    ready,
    reset,
  };
}
