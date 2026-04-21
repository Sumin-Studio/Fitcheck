import type { DetectionBox } from "./types";

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

function generateCode(): string {
  return (
    "#" +
    Math.floor(Math.random() * 99999)
      .toString()
      .padStart(5, "0") +
    "//"
  );
}

const regionCodes: Record<string, string> = {};

function getCode(id: string): string {
  if (!regionCodes[id]) regionCodes[id] = generateCode();
  return regionCodes[id];
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function landmarksToBoxes(landmarks: Landmark[]): DetectionBox[] {
  if (landmarks.length < 33) return [];

  const minVisibility = 0.5;
  const margin = 0.03;
  const boxes: DetectionBox[] = [];

  const visible = (landmark?: Landmark) =>
    !!landmark && (landmark.visibility ?? 0) > minVisibility;

  const nose = landmarks[0];
  const lEye = landmarks[2];
  const rEye = landmarks[5];
  const lEar = landmarks[7];
  const rEar = landmarks[8];
  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lHip = landmarks[23];
  const rHip = landmarks[24];

  const headPoints = [nose, lEye, rEye, lEar, rEar].filter(visible);

  if (headPoints.length >= 3 && visible(lShoulder) && visible(rShoulder)) {
    const minX = Math.min(...headPoints.map((point) => point.x));
    const maxX = Math.max(...headPoints.map((point) => point.x));
    const minY = Math.min(...headPoints.map((point) => point.y));
    const maxY = Math.max(...headPoints.map((point) => point.y));
    const headWidth = Math.max(0.08, maxX - minX);
    const shoulderLine = Math.min(lShoulder.y, rShoulder.y);

    const x = clamp(minX - headWidth * 0.35, 0, 1);
    const y = clamp(minY - headWidth * 0.85, 0, 1);
    const x2 = clamp(maxX + headWidth * 0.35, 0, 1);
    const y2 = clamp(
      Math.min(shoulderLine - margin * 0.2, maxY + headWidth * 0.85),
      0,
      1
    );

    if (x2 - x > 0.04 && y2 - y > 0.04) {
      boxes.push({
        id: "hair",
        label: "HAIR",
        code: getCode("hair"),
        x,
        y,
        width: x2 - x,
        height: y2 - y,
        visible: true,
      });
    }
  }

  if (visible(lShoulder) && visible(rShoulder) && visible(lHip) && visible(rHip)) {
    const x = clamp(
      Math.min(lShoulder.x, rShoulder.x, lHip.x, rHip.x) - margin,
      0,
      1
    );
    const y = clamp(Math.min(lShoulder.y, rShoulder.y) - margin, 0, 1);
    const x2 = clamp(
      Math.max(lShoulder.x, rShoulder.x, lHip.x, rHip.x) + margin,
      0,
      1
    );
    const y2 = clamp(Math.max(lHip.y, rHip.y) + margin * 0.5, 0, 1);

    boxes.push({
      id: "torso",
      label: "UPPER",
      code: getCode("torso"),
      x,
      y,
      width: x2 - x,
      height: y2 - y,
      visible: true,
    });
  }

  const lKnee = landmarks[25];
  const rKnee = landmarks[26];

  if (visible(lHip) && visible(rHip) && visible(lKnee) && visible(rKnee)) {
    const x = clamp(Math.min(lHip.x, rHip.x, lKnee.x, rKnee.x) - margin, 0, 1);
    const y = clamp(Math.min(lHip.y, rHip.y) - margin * 0.5, 0, 1);
    const x2 = clamp(Math.max(lHip.x, rHip.x, lKnee.x, rKnee.x) + margin, 0, 1);
    const y2 = clamp(Math.max(lKnee.y, rKnee.y) + margin * 0.5, 0, 1);

    boxes.push({
      id: "lower",
      label: "LOWER",
      code: getCode("lower"),
      x,
      y,
      width: x2 - x,
      height: y2 - y,
      visible: true,
    });
  }

  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const lHeel = landmarks[29];
  const rHeel = landmarks[30];
  const lFoot = landmarks[31];
  const rFoot = landmarks[32];

  if (visible(lAnkle) && visible(rAnkle)) {
    const footLandmarks = [lAnkle, rAnkle];
    if (visible(lHeel)) footLandmarks.push(lHeel);
    if (visible(rHeel)) footLandmarks.push(rHeel);
    if (visible(lFoot)) footLandmarks.push(lFoot);
    if (visible(rFoot)) footLandmarks.push(rFoot);

    const x = clamp(
      Math.min(...footLandmarks.map((landmark) => landmark.x)) - margin * 1.5,
      0,
      1
    );
    const y = clamp(
      Math.min(...footLandmarks.map((landmark) => landmark.y)) - margin,
      0,
      1
    );
    const x2 = clamp(
      Math.max(...footLandmarks.map((landmark) => landmark.x)) + margin * 1.5,
      0,
      1
    );
    const y2 = clamp(
      Math.max(...footLandmarks.map((landmark) => landmark.y)) + margin,
      0,
      1
    );

    boxes.push({
      id: "shoes",
      label: "SHOES",
      code: getCode("shoes"),
      x,
      y,
      width: x2 - x,
      height: y2 - y,
      visible: true,
    });
  }

  return boxes;
}
