import type { GestureRecognizerResult } from "@mediapipe/tasks-vision";

/**
 * Check if the "Victory" (peace sign) gesture is detected
 * with sufficient confidence.
 */
export function isVictoryGesture(result: GestureRecognizerResult): boolean {
  if (!result.gestures || result.gestures.length === 0) return false;

  return result.gestures.some((handGestures) =>
    handGestures.some(
      (gesture) =>
        gesture.categoryName === "Victory" && gesture.score >= 0.65
    )
  );
}
