"use client";

import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import type { DetectionBox, GestureState, HandLandmarks } from "@/lib/types";

interface DetectionCanvasProps {
  boxes: DetectionBox[];
  handLandmarks: HandLandmarks[];
  gestureState: GestureState;
  videoRef: RefObject<HTMLVideoElement | null>;
}

const BOX_STROKE = "rgba(255, 255, 255, 0.92)";
const LABEL_FILL = "#0035e8";
const LABEL_TEXT = "rgba(255, 255, 255, 0.98)";
const HAND_IDLE = "rgba(86, 136, 255, 0.5)";
const HAND_ACTIVE = "rgba(255, 255, 255, 0.98)";
const HAND_GLOW = "rgba(0, 53, 232, 0.5)";
const LABEL_FONT = "8px monospace";
const HAND_CONNECTIONS = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
] as const;

interface VideoMapping {
  offsetX: number;
  offsetY: number;
  renderW: number;
  renderH: number;
}

function getVideoMapping(
  width: number,
  height: number,
  videoWidth: number,
  videoHeight: number
): VideoMapping {
  const videoAspect = videoWidth / videoHeight;
  const screenAspect = width / height;

  if (videoAspect > screenAspect) {
    const renderH = height;
    const renderW = height * videoAspect;
    return {
      offsetX: (width - renderW) / 2,
      offsetY: 0,
      renderW,
      renderH,
    };
  }

  const renderW = width;
  const renderH = width / videoAspect;
  return {
    offsetX: 0,
    offsetY: (height - renderH) / 2,
    renderW,
    renderH,
  };
}

function mapPoint(x: number, y: number, mapping: VideoMapping) {
  return {
    x: mapping.offsetX + (1 - x) * mapping.renderW,
    y: mapping.offsetY + y * mapping.renderH,
  };
}

export function DetectionCanvas({
  boxes,
  handLandmarks,
  gestureState,
  videoRef,
}: DetectionCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (videoWidth === 0 || videoHeight === 0) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;

    ctx.clearRect(0, 0, w, h);

    const mapping = getVideoMapping(w, h, videoWidth, videoHeight);
    const handActive =
      gestureState === "holding" || gestureState === "triggered";

    for (const box of boxes) {
      if (!box.visible) continue;

      const mirroredX = 1 - box.x - box.width;
      const bx = mapping.offsetX + mirroredX * mapping.renderW;
      const by = mapping.offsetY + box.y * mapping.renderH;
      const bw = box.width * mapping.renderW;
      const bh = box.height * mapping.renderH;

      ctx.save();
      ctx.strokeStyle = BOX_STROKE;
      ctx.lineWidth = 1.75;
      ctx.shadowColor = "rgba(255, 255, 255, 0.22)";
      ctx.shadowBlur = 10;
      ctx.strokeRect(bx, by, bw, bh);

      const cornerLen = Math.min(20, bw * 0.2, bh * 0.2);
      ctx.lineWidth = 2.8;

      ctx.beginPath();
      ctx.moveTo(bx, by + cornerLen);
      ctx.lineTo(bx, by);
      ctx.lineTo(bx + cornerLen, by);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(bx + bw - cornerLen, by);
      ctx.lineTo(bx + bw, by);
      ctx.lineTo(bx + bw, by + cornerLen);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(bx, by + bh - cornerLen);
      ctx.lineTo(bx, by + bh);
      ctx.lineTo(bx + cornerLen, by + bh);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(bx + bw - cornerLen, by + bh);
      ctx.lineTo(bx + bw, by + bh);
      ctx.lineTo(bx + bw, by + bh - cornerLen);
      ctx.stroke();

      const labelText = box.label;
      ctx.font = LABEL_FONT;
      const textWidth = ctx.measureText(labelText).width;
      const labelPadX = 6;
      const labelH = 18;
      const labelW = textWidth + labelPadX * 2 + 12;

      ctx.shadowBlur = 0;
      ctx.fillStyle = LABEL_FILL;
      ctx.fillRect(bx, by - labelH - 6, labelW, labelH);
      ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
      ctx.fillRect(bx + 6, by - labelH, 4, 4);

      ctx.fillStyle = LABEL_TEXT;
      ctx.fillText(labelText, bx + 16, by - 10);
      ctx.restore();
    }

    if (handLandmarks.length === 0) return;

    ctx.save();
    ctx.strokeStyle = handActive ? HAND_ACTIVE : HAND_IDLE;
    ctx.fillStyle = handActive ? HAND_ACTIVE : HAND_IDLE;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = handActive ? 3 : 1.8;
    ctx.shadowColor = handActive ? HAND_GLOW : "transparent";
    ctx.shadowBlur = handActive ? 14 : 0;

    for (const hand of handLandmarks) {
      for (const [startIndex, endIndex] of HAND_CONNECTIONS) {
        const start = hand[startIndex];
        const end = hand[endIndex];
        if (!start || !end) continue;

        const from = mapPoint(start.x, start.y, mapping);
        const to = mapPoint(end.x, end.y, mapping);

        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
      }

      for (let index = 0; index < hand.length; index++) {
        const landmark = hand[index];
        const point = mapPoint(landmark.x, landmark.y, mapping);
        const radius = index === 0 ? 4 : handActive ? 3.4 : 2.6;

        ctx.beginPath();
        ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, [boxes, gestureState, handLandmarks, videoRef]);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-10 pointer-events-none"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
