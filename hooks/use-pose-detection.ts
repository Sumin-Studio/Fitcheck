"use client";

import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import type { DetectionBox } from "@/lib/types";
import { getPoseLandmarker } from "@/lib/mediapipe";
import { landmarksToBoxes } from "@/lib/detection-boxes";

interface UsePoseDetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
}

export function usePoseDetection({
  videoRef,
  enabled,
}: UsePoseDetectionOptions) {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(-1);
  const frameCountRef = useRef(0);
  const boxesRef = useRef<DetectionBox[]>([]);

  const [boxes, setBoxes] = useState<DetectionBox[]>([]);
  const [ready, setReady] = useState(false);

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
      const landmarker = landmarkerRef.current;

      if (!video || !landmarker || video.readyState < 2) {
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
        const result = landmarker.detectForVideo(video, now);
        if (result.landmarks && result.landmarks.length > 0) {
          const nextBoxes = landmarksToBoxes(result.landmarks[0]);
          boxesRef.current = nextBoxes;

          frameCountRef.current++;
          if (frameCountRef.current % 2 === 0) {
            setBoxes(nextBoxes);
          }
        } else if (boxesRef.current.length > 0) {
          boxesRef.current = [];
          setBoxes([]);
        }
      } catch {
        // MediaPipe can throw on invalid frames; skip that frame.
      }

      rafRef.current = requestAnimationFrame(detect);
    }

    async function init() {
      try {
        const landmarker = await getPoseLandmarker();
        if (cancelled) return;
        landmarkerRef.current = landmarker;
        setReady(true);
        rafRef.current = requestAnimationFrame(detect);
      } catch (error) {
        console.warn("PoseLandmarker failed to load:", error);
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
  }, [enabled, videoRef]);

  return { boxes, ready };
}
