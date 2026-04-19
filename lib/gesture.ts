import type { GestureRecognizerResult } from "@mediapipe/tasks-vision";

/**
 * Check if the "Victory" (peace sign) gesture is detected
 * with sufficient confidence.
 */
export function isVictoryGesture(result: GestureRecognizerResult): boolean {
  if (!result.gestures || result.gestures.length === 0) return false;

  const topGesture = result.gestures[0]?.[0];
  if (!topGesture) return false;

  return (
    topGesture.categoryName === "Victory" && topGesture.score >= 0.65
  );
}
