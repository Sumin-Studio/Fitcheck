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

// Stable codes per region so they don't flicker every frame
const regionCodes: Record<string, string> = {};
function getCode(id: string): string {
  if (!regionCodes[id]) regionCodes[id] = generateCode();
  return regionCodes[id];
}

function pad(val: number, margin: number): number {
  return Math.max(0, val - margin);
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

/**
 * Derive clothing-region bounding boxes from MediaPipe pose landmarks.
 * Landmarks are normalized 0..1 (x = left-to-right, y = top-to-bottom).
 *
 * Regions:
 *  - torso:  shoulders (11,12) → hips (23,24)
 *  - lower:  hips (23,24) → knees (25,26)
 *  - feet:   ankles (27,28) → foot tips (31,32)
 */
export function landmarksToBoxes(landmarks: Landmark[]): DetectionBox[] {
  if (landmarks.length < 33) return [];

  const minVisibility = 0.5;
  const margin = 0.03; // padding around region

  const boxes: DetectionBox[] = [];

  // Torso: shoulders → hips
  const lShoulder = landmarks[11];
  const rShoulder = landmarks[12];
  const lHip = landmarks[23];
  const rHip = landmarks[24];

  if (
    (lShoulder.visibility ?? 0) > minVisibility &&
    (rShoulder.visibility ?? 0) > minVisibility &&
    (lHip.visibility ?? 0) > minVisibility &&
    (rHip.visibility ?? 0) > minVisibility
  ) {
    const x = clamp(Math.min(lShoulder.x, rShoulder.x, lHip.x, rHip.x) - margin, 0, 1);
    const y = clamp(Math.min(lShoulder.y, rShoulder.y) - margin, 0, 1);
    const x2 = clamp(Math.max(lShoulder.x, rShoulder.x, lHip.x, rHip.x) + margin, 0, 1);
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

  // Lower body: hips → knees
  const lKnee = landmarks[25];
  const rKnee = landmarks[26];

  if (
    (lHip.visibility ?? 0) > minVisibility &&
    (rHip.visibility ?? 0) > minVisibility &&
    (lKnee.visibility ?? 0) > minVisibility &&
    (rKnee.visibility ?? 0) > minVisibility
  ) {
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

  // Feet: ankles → foot tips
  const lAnkle = landmarks[27];
  const rAnkle = landmarks[28];
  const lFoot = landmarks[31];
  const rFoot = landmarks[32];

  if (
    (lAnkle.visibility ?? 0) > minVisibility &&
    (rAnkle.visibility ?? 0) > minVisibility
  ) {
    const footLandmarks = [lAnkle, rAnkle];
    if ((lFoot.visibility ?? 0) > minVisibility) footLandmarks.push(lFoot);
    if ((rFoot.visibility ?? 0) > minVisibility) footLandmarks.push(rFoot);

    const x = clamp(Math.min(...footLandmarks.map((l) => l.x)) - margin * 1.5, 0, 1);
    const y = clamp(Math.min(...footLandmarks.map((l) => l.y)) - margin, 0, 1);
    const x2 = clamp(Math.max(...footLandmarks.map((l) => l.x)) + margin * 1.5, 0, 1);
    const y2 = clamp(Math.max(...footLandmarks.map((l) => l.y)) + margin, 0, 1);

    boxes.push({
      id: "feet",
      label: "FEET",
      code: getCode("feet"),
      x,
      y,
      width: x2 - x,
      height: y2 - y,
      visible: true,
    });
  }

  return boxes;
}
