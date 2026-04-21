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
        className="h-full w-full object-cover"
        style={{
          transform: "scaleX(-1)",
          filter:
            "saturate(0.94) contrast(1.02) brightness(1.03) hue-rotate(-6deg)",
        }}
        playsInline
        muted
        autoPlay
      />

      {status === "requesting" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black">
          <p className="blink-cursor font-[var(--font-pixel)] text-[10px] text-foreground/72">
            REQUESTING CAMERA ACCESS
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black">
          <p className="max-w-sm text-center font-[var(--font-pixel)] text-[10px] leading-relaxed text-foreground/86">
            {error}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="border border-white/75 bg-white px-4 py-2 font-[var(--font-pixel)] text-[8px] text-primary transition-colors hover:bg-white/92"
          >
            RETRY
          </button>
        </div>
      )}
    </div>
  );
}
