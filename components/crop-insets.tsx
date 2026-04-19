"use client";

import { useRef, useEffect, useState } from "react";
import type { RefObject } from "react";
import type { DetectionBox } from "@/lib/types";

interface CropInsetsProps {
  boxes: DetectionBox[];
  videoRef: RefObject<HTMLVideoElement | null>;
}

interface CropData {
  id: string;
  label: string;
  code: string;
  dataUrl: string;
}

/**
 * Renders zoomed crop thumbnails of detected clothing regions.
 * Extracts pixels from the live video element.
 */
export function CropInsets({ boxes, videoRef }: CropInsetsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [crops, setCrops] = useState<CropData[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }

    let running = true;

    function extractCrops() {
      if (!running) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || boxes.length === 0) {
        rafRef.current = requestAnimationFrame(extractCrops);
        return;
      }

      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (vw === 0 || vh === 0) {
        rafRef.current = requestAnimationFrame(extractCrops);
        return;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const newCrops: CropData[] = [];

      for (const box of boxes) {
        if (!box.visible) continue;

        // Landmarks are normalized. Mirror X for selfie.
        const sx = (1 - box.x - box.width) * vw;
        const sy = box.y * vh;
        const sw = box.width * vw;
        const sh = box.height * vh;

        // Skip tiny or out-of-bounds regions
        if (sw < 20 || sh < 20) continue;

        const cropSize = 80;
        canvas.width = cropSize;
        canvas.height = cropSize;

        ctx.clearRect(0, 0, cropSize, cropSize);

        // Draw mirrored crop (video is selfie-mirrored)
        ctx.save();
        ctx.translate(cropSize, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(
          video,
          Math.max(0, sx),
          Math.max(0, sy),
          Math.min(sw, vw - sx),
          Math.min(sh, vh - sy),
          0,
          0,
          cropSize,
          cropSize
        );
        ctx.restore();

        newCrops.push({
          id: box.id,
          label: box.label,
          code: box.code,
          dataUrl: canvas.toDataURL("image/jpeg", 0.6),
        });
      }

      setCrops(newCrops);

      // Update crops at ~5fps
      setTimeout(() => {
        if (running) {
          rafRef.current = requestAnimationFrame(extractCrops);
        }
      }, 200);
    }

    rafRef.current = requestAnimationFrame(extractCrops);

    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [boxes, videoRef]);

  if (crops.length === 0) return null;

  return (
    <div className="fixed top-14 left-3 z-[15] flex flex-col gap-2 pointer-events-none">
      {crops.map((crop) => (
        <div key={crop.id} className="relative">
          {/* Thumbnail */}
          <div className="w-16 h-16 border border-primary/60 overflow-hidden relative">
            <img
              src={crop.dataUrl}
              alt={crop.label}
              className="w-full h-full object-cover"
            />
            {/* Scanline overlay on thumbnail */}
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent" />
          </div>

          {/* Label tag */}
          <div className="flex items-center gap-1 mt-0.5">
            <div className="w-1 h-1 bg-primary/80" />
            <span className="font-mono text-[7px] text-primary/70 uppercase tracking-wider">
              {crop.label}
            </span>
            <span className="font-mono text-[6px] text-foreground/30">
              {crop.code}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
