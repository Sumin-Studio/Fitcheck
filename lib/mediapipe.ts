import {
  PoseLandmarker,
  GestureRecognizer,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

let poseLandmarker: PoseLandmarker | null = null;
let gestureRecognizer: GestureRecognizer | null = null;
let visionFileset: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>> | null = null;

async function getFileset() {
  if (!visionFileset) {
    visionFileset = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
    );
  }
  return visionFileset;
}

export async function getPoseLandmarker(): Promise<PoseLandmarker> {
  if (poseLandmarker) return poseLandmarker;

  const fileset = await getFileset();
  poseLandmarker = await PoseLandmarker.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numPoses: 1,
  });

  return poseLandmarker;
}

export async function getGestureRecognizer(): Promise<GestureRecognizer> {
  if (gestureRecognizer) return gestureRecognizer;

  const fileset = await getFileset();
  gestureRecognizer = await GestureRecognizer.createFromOptions(fileset, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task",
      delegate: "GPU",
    },
    runningMode: "VIDEO",
    numHands: 2,
  });

  return gestureRecognizer;
}
