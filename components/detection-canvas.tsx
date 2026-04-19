"use client";

import { useEffect, useRef } from "react";
import type { DetectionBox } from "@/lib/types";

interface DetectionCanvasProps {
  boxes: DetectionBox[];
  videoWidth: number;
  videoHeight: number;
}

const RED = "rgba(239, 68, 68, 0.8)";
const RED_DIM = "rgba(239, 68, 68, 0.25)";
const FONT = "10px monospace";
const LABEL_FONT = "8px monospace";

export function DetectionCanvas({
  boxes,
  videoWidth,
  videoHeight,
}: DetectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Match canvas to display size
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    if (boxes.length === 0 || videoWidth === 0 || videoHeight === 0) return;

    // Video is mirrored and object-cover, so we need to compute the mapping
    // object-cover: scale to fill, then center-crop
    const videoAspect = videoWidth / videoHeight;
    const screenAspect = w / h;

    let renderW: number, renderH: number, offsetX: number, offsetY: number;

    if (videoAspect > screenAspect) {
      // Video is wider — height fills, width is cropped
      renderH = h;
      renderW = h * videoAspect;
      offsetX = (w - renderW) / 2;
      offsetY = 0;
    } else {
      // Video is taller — width fills, height is cropped
      renderW = w;
      renderH = w / videoAspect;
      offsetX = 0;
      offsetY = (h - renderH) / 2;
    }

    for (const box of boxes) {
      if (!box.visible) continue;

      // Landmarks are normalized 0..1, mirror X for selfie camera
      const mirroredX = 1 - box.x - box.width;

      const bx = offsetX + mirroredX * renderW;
      const by = offsetY + box.y * renderH;
      const bw = box.width * renderW;
      const bh = box.height * renderH;

      // Draw bounding box
      ctx.strokeStyle = RED;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, bw, bh);

      // Corner accents (thicker, shorter lines at each corner)
      const cornerLen = Math.min(12, bw * 0.15, bh * 0.15);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = RED;

      // Top-left
      ctx.beginPath();
      ctx.moveTo(bx, by + cornerLen);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + cornerLen, by);
      ctx.stroke();

      // Top-right
      ctx.beginPath();
      ctx.moveTo(bx + bw - cornerLen, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + cornerLen);
      ctx.stroke();

      // Bottom-left
      ctx.beginPath();
      ctx.moveTo(bx, by + bh - cornerLen);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + cornerLen, by + bh);
      ctx.stroke();

      // Bottom-right
      ctx.beginPath();
      ctx.moveTo(bx + bw - cornerLen, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by + bh - cornerLen);
      ctx.stroke();

      // Label tag background
      ctx.lineWidth = 1;
      const labelText = `${box.label}  ${box.code}`;
      ctx.font = LABEL_FONT;
      const textWidth = ctx.measureText(labelText).width;
      const labelPadX = 4;
      const labelH = 14;

      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(bx, by - labelH, textWidth + labelPadX * 2, labelH);

      // Label left accent bar
      ctx.fillStyle = RED;
      ctx.fillRect(bx, by - labelH, 2, labelH);

      // Label text
      ctx.fillStyle = RED;
      ctx.font = LABEL_FONT;
      ctx.fillText(labelText, bx + labelPadX + 2, by - 4);
    }
  }, [boxes, videoWidth, videoHeight]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-10 pointer-events-none"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
