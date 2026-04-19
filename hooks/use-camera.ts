"use client";

import { useEffect, useRef, useState } from "react";

export type CameraStatus = "requesting" | "active" | "error";

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>("requesting");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function start() {
      try {
        if (streamRef.current) {
          if (videoRef.current) {
            videoRef.current.srcObject = streamRef.current;
            await videoRef.current.play();
          }
          if (mounted) setStatus("active");
          return;
        }

        // Race against a timeout so preview/headless environments don't hang
        const streamPromise = navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });
        const timeoutPromise = new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Camera request timed out")), 10000)
        );
        const stream = await Promise.race([streamPromise, timeoutPromise]);

        streamRef.current = stream;

        if (videoRef.current && mounted) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          setStatus("active");
        }
      } catch {
        if (mounted) {
          setStatus("error");
          setError("Camera access needed to judge the fit.");
        }
      }
    }

    start();
    return () => {
      mounted = false;
    };
  }, []);

  return { videoRef, status, error };
}
