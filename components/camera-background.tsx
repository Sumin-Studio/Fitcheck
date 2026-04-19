"use client";

import type { RefObject } from "react";
import type { CameraStatus } from "@/hooks/use-camera";

interface CameraBackgroundProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  status: CameraStatus;
  error: string | null;
}

export function CameraBackground({
  videoRef,
  status,
  error,
}: CameraBackgroundProps) {
  return (
    <div className="fixed inset-0 z-0 bg-black">
      <video
        ref={videoRef}
        className="w-full h-full object-cover"
        style={{
          transform: "scaleX(-1)",
          filter: "sepia(0.12) contrast(1.05) brightness(1.02) saturate(1.1)",
        }}
        playsInline
        muted
        autoPlay
      />

      {status === "requesting" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <p className="font-[var(--font-pixel)] text-[10px] text-red-400/60 blink-cursor">
            REQUESTING CAMERA ACCESS
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black">
          <p className="font-[var(--font-pixel)] text-[10px] text-red-400 text-center leading-relaxed">
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="font-[var(--font-pixel)] text-[8px] text-red-400 border border-red-400 px-4 py-2 hover:bg-red-400/10 transition-colors"
          >
            RETRY
          </button>
        </div>
      )}
    </div>
  );
}
