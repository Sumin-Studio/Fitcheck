"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import type { RefObject } from "react";
import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import type { DetectionBox } from "@/lib/types";
import { getPoseLandmarker } from "@/lib/mediapipe";
import { landmarksToBoxes } from "@/lib/detection-boxes";

interface UsePoseDetectionOptions {
  videoRef: RefObject<HTMLVideoElement | null>;
  enabled: boolean;
}

export function usePoseDetection({ videoRef, enabled }: UsePoseDetectionOptions) {
  const landmarkerRef = useRef<PoseLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(-1);
  const [boxes, setBoxes] = useState<DetectionBox[]>([]);
  const [ready, setReady] = useState(false);
  const boxesRef = useRef<DetectionBox[]>([]);

  // Throttle setState to ~15fps to avoid excessive re-renders
  const frameCountRef = useRef(0);

  const detect = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !landmarker || video.readyState < 2) {
      rafRef.current = requestAnimationFrame(detect);
      return;
    }

    const now = performance.now();
    // MediaPipe requires strictly increasing timestamps
    if (now <= lastTimeRef.current) {
      rafRef.current = requestAnimationFrame(detect);
      return;
    }
    lastTimeRef.current = now;

    try {
      const result = landmarker.detectForVideo(video, now);
      if (result.landmarks && result.landmarks.length > 0) {
        const newBoxes = landmarksToBoxes(result.landmarks[0]);
        boxesRef.current = newBoxes;

        // Update state every 2nd frame (~15fps visual updates)
        frameCountRef.current++;
        if (frameCountRef.current % 2 === 0) {
          setBoxes(newBoxes);
        }
      } else {
        if (boxesRef.current.length > 0) {
          boxesRef.current = [];
          setBoxes([]);
        }
      }
    } catch {
      // MediaPipe can throw on invalid frames; just skip
    }

    rafRef.current = requestAnimationFrame(detect);
  }, [videoRef]);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function init() {
      try {
        const landmarker = await getPoseLandmarker();
        if (cancelled) return;
        landmarkerRef.current = landmarker;
        setReady(true);
        rafRef.current = requestAnimationFrame(detect);
      } catch (err) {
        console.warn("PoseLandmarker failed to load:", err);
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

  return { boxes, ready };
}
