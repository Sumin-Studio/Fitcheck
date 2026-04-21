"use client";

import { useRef, useEffect, useState } from "react";
import type { RefObject } from "react";
import type { CropInsetDescriptor, DetectionBox } from "@/lib/types";

interface CropInsetsProps {
  boxes: DetectionBox[];
  insets: CropInsetDescriptor[];
  videoRef: RefObject<HTMLVideoElement | null>;
}

interface CropData {
  id: string;
  label: string;
  dataUrl: string;
}

export function CropInsets({ boxes, insets, videoRef }: CropInsetsProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [crops, setCrops] = useState<CropData[]>([]);
  const rafRef = useRef<number | null>(null);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }

    let running = true;

    function extractCrops() {
      if (!running) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2 || insets.length === 0) {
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

      const boxMap = new Map(boxes.map((box) => [box.id, box]));
      const nextCrops: CropData[] = [];

      for (const inset of insets) {
        const box = boxMap.get(inset.id);
        if (!box || !box.visible) continue;

        const sx = (1 - box.x - box.width) * vw;
        const sy = box.y * vh;
        const sw = box.width * vw;
        const sh = box.height * vh;

        if (sw < 20 || sh < 20) continue;

        const cropWidth = Math.round(inset.frame.width);
        const cropHeight = Math.round(inset.frame.height);
        canvas.width = cropWidth;
        canvas.height = cropHeight;

        ctx.clearRect(0, 0, cropWidth, cropHeight);
        ctx.save();
        ctx.translate(cropWidth, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(
          video,
          Math.max(0, sx),
          Math.max(0, sy),
          Math.min(sw, vw - sx),
          Math.min(sh, vh - sy),
          0,
          0,
          cropWidth,
          cropHeight
        );
        ctx.restore();

        nextCrops.push({
          id: inset.id,
          label: inset.label,
          dataUrl: canvas.toDataURL("image/jpeg", 0.72),
        });
      }

      setCrops(nextCrops);

      timeoutRef.current = window.setTimeout(() => {
        if (running) {
          rafRef.current = requestAnimationFrame(extractCrops);
        }
      }, 200);
    }

    rafRef.current = requestAnimationFrame(extractCrops);

    return () => {
      running = false;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, [boxes, insets, videoRef]);

  if (crops.length === 0 || insets.length === 0) return null;

  const cropMap = new Map(crops.map((crop) => [crop.id, crop]));

  return (
    <div className="fixed inset-0 z-[15] pointer-events-none">
      {insets.map((inset) => {
        const crop = cropMap.get(inset.id);
        if (!crop) return null;

        return (
          <div
            key={inset.id}
            className="absolute flex flex-col"
            style={{ left: inset.frame.x, top: inset.frame.y }}
          >
            <div
              className="relative overflow-hidden border border-white/90"
              style={{ width: inset.frame.width, height: inset.frame.width }}
            >
              <img
                src={crop.dataUrl}
                alt={crop.label}
                className="h-full w-full object-cover object-center"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 self-start bg-[#0035e8]/70 px-2 py-0.5">
              <div className="h-1.5 w-1.5 bg-white/40" />
              <span className="font-mono text-[8px] uppercase tracking-[0.26em] text-white">
                {crop.label}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
