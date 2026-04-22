"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { AppState, AnalysisResult, VibeProfile } from "@/lib/types";
import { getCropInsetDescriptors } from "@/lib/crop-insets";
import { useCamera } from "@/hooks/use-camera";
import { usePoseDetection } from "@/hooks/use-pose-detection";
import { useGestureDetection } from "@/hooks/use-gesture-detection";
import { CameraBackground } from "@/components/camera-background";
import { DetectionCanvas } from "@/components/detection-canvas";
import { CropInsets } from "@/components/crop-insets";
import { HudOverlay } from "@/components/hud-overlay";
import { GesturePrompt } from "@/components/gesture-prompt";
import { AnalyzingOverlay } from "@/components/analyzing-overlay";
import { ResultsHud } from "@/components/results-hud";
import { VibeSettings } from "@/components/vibe-settings";

const STORAGE_KEY = "fitcheck-vibe-profile";
const CAPTURE_MAX_DIMENSION = 768;

function captureFrame(video: HTMLVideoElement) {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;

  if (!sourceWidth || !sourceHeight) {
    return null;
  }

  const scale = Math.min(
    1,
    CAPTURE_MAX_DIMENSION / Math.max(sourceWidth, sourceHeight)
  );
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }

  context.drawImage(video, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", 0.76);
}

async function requestAnalysis(
  imageDataUrl: string,
  profile: VibeProfile
): Promise<AnalysisResult> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      imageDataUrl,
      profile,
    }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const payload = (await response.json()) as { result?: AnalysisResult };

  if (!payload.result) {
    throw new Error("Analysis response missing result payload.");
  }

  return payload.result;
}

async function requestBenchmarkProfiles(
  profile: Pick<VibeProfile, "lookReferenceImages" | "fitReferenceImages">
): Promise<Pick<VibeProfile, "lookBenchmarkProfile" | "fitBenchmarkProfile">> {
  const response = await fetch("/api/benchmark-profiles", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ profile }),
  });

  if (!response.ok) {
    throw new Error(await response.text());
  }

  const payload = (await response.json()) as {
    profile?: Pick<VibeProfile, "lookBenchmarkProfile" | "fitBenchmarkProfile">;
  };

  if (!payload.profile) {
    throw new Error("Benchmark profile response missing payload.");
  }

  return payload.profile;
}

function loadVibeProfile(): VibeProfile {
  if (typeof window === "undefined") {
    return {
      lookReferenceImages: [],
      fitReferenceImages: [],
      lookBenchmarkProfile: null,
      fitBenchmarkProfile: null,
    };
  }

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<VibeProfile> & {
        referenceImages?: string[];
      };

      return {
        // Gracefully migrate older single-bucket configs.
        lookReferenceImages: Array.isArray(parsed.lookReferenceImages)
          ? parsed.lookReferenceImages
          : Array.isArray(parsed.referenceImages)
            ? parsed.referenceImages
            : [],
        fitReferenceImages: Array.isArray(parsed.fitReferenceImages)
          ? parsed.fitReferenceImages
          : [],
        lookBenchmarkProfile:
          typeof parsed.lookBenchmarkProfile === "string"
            ? parsed.lookBenchmarkProfile
            : null,
        fitBenchmarkProfile:
          typeof parsed.fitBenchmarkProfile === "string"
            ? parsed.fitBenchmarkProfile
            : null,
      };
    }
  } catch {}

  return {
    lookReferenceImages: [],
    fitReferenceImages: [],
    lookBenchmarkProfile: null,
    fitBenchmarkProfile: null,
  };
}

export default function Home() {
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera();
  const requestIdRef = useRef(0);

  const [appState, setAppState] = useState<AppState>("camera");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(
    null
  );
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [vibeSettingsOpen, setVibeSettingsOpen] = useState(false);
  const [vibeProfile, setVibeProfile] = useState<VibeProfile>(loadVibeProfile);

  const cameraActive = cameraStatus === "active";

  const { boxes, ready: poseReady } = usePoseDetection({
    videoRef,
    enabled: cameraActive,
  });
  const cropInsets = useMemo(() => getCropInsetDescriptors(boxes), [boxes]);

  const beginAnalyzing = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    const capture = captureFrame(video);
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setAnalysisResult(null);
    setAnalysisError(null);
    setAppState("analyzing");

    if (!capture) {
      setAppState("camera");
      setAnalysisError("Could not capture a frame. Try the fitcheck again.");
      return;
    }

    void requestAnalysis(capture, vibeProfile)
      .then((result) => {
        if (requestIdRef.current !== requestId) return;
        setAnalysisResult(result);
      })
      .catch((error) => {
        console.warn("Fitcheck AI request failed:", error);
        if (requestIdRef.current !== requestId) return;
        setAnalysisResult(null);
        setAppState("camera");
        setAnalysisError("Fitcheck analysis failed. Try again in a moment.");
      });
  }, [videoRef, vibeProfile]);

  const handleGestureTriggered = useCallback(() => {
    if (appState !== "camera") return;
    setTimeout(beginAnalyzing, 400);
  }, [appState, beginAnalyzing]);

  const {
    gestureState,
    holdProgress,
    handLandmarks,
    reset: resetGesture,
  } = useGestureDetection({
    videoRef,
    enabled: cameraActive && appState === "camera",
    onTriggered: handleGestureTriggered,
  });

  useEffect(() => {
    if (appState === "camera") {
      resetGesture();
    }
  }, [appState, resetGesture]);

  const handleFallbackCapture = useCallback(() => {
    if (appState !== "camera") return;
    beginAnalyzing();
  }, [appState, beginAnalyzing]);

  const handleAnalysisComplete = useCallback(() => {
    setAppState("results");
  }, []);

  const handleRetry = useCallback(() => {
    requestIdRef.current += 1;
    setAnalysisResult(null);
    setAnalysisError(null);
    setAppState("camera");
  }, []);

  const handleSaveVibe = useCallback(async (profile: VibeProfile) => {
    requestIdRef.current += 1;
    const generatedProfiles =
      profile.lookReferenceImages.length === 0 &&
      profile.fitReferenceImages.length === 0
        ? {
            lookBenchmarkProfile: null,
            fitBenchmarkProfile: null,
          }
        : await requestBenchmarkProfiles({
            lookReferenceImages: profile.lookReferenceImages,
            fitReferenceImages: profile.fitReferenceImages,
          });

    const nextProfile: VibeProfile = {
      ...profile,
      ...generatedProfiles,
    };

    setVibeProfile(nextProfile);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextProfile));
    } catch {}

    setAnalysisResult(null);
    setAnalysisError(null);
    setAppState("camera");
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden">
      <CameraBackground
        videoRef={videoRef}
        status={cameraStatus}
        error={cameraError}
      />

      <DetectionCanvas
        boxes={boxes}
        handLandmarks={handLandmarks}
        gestureState={gestureState}
        videoRef={videoRef}
      />

      <CropInsets boxes={boxes} insets={cropInsets} videoRef={videoRef} />

      <HudOverlay />

      <AnimatePresence>
        {appState === "camera" && cameraActive && (
          <GesturePrompt
            gestureState={gestureState}
            holdProgress={holdProgress}
            onFallbackCapture={handleFallbackCapture}
            poseReady={poseReady}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {appState === "analyzing" && (
          <AnalyzingOverlay
            result={analysisResult}
            onComplete={handleAnalysisComplete}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {appState === "results" && analysisResult && (
          <ResultsHud
            result={analysisResult}
            onRetry={handleRetry}
            resumeFromPreview
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {analysisError && appState === "camera" && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="pointer-events-auto fixed bottom-8 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem))] -translate-x-1/2 border border-[#ff6b6b]/30 bg-[rgba(34,6,10,0.9)] px-4 py-3 text-center shadow-[0_18px_60px_rgba(0,0,0,0.42)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#ffd3d3]">
                {analysisError}
              </p>
              <button
                type="button"
                onClick={() => setAnalysisError(null)}
                className="shrink-0 border border-white/14 bg-white/6 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[0.18em] text-foreground/88 transition-colors hover:bg-white/10"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!vibeSettingsOpen && (
        <button
          onClick={() => setVibeSettingsOpen(true)}
          className="pointer-events-auto fixed bottom-8 right-8 z-40 border border-white/90 bg-[rgba(3,8,22,0.72)] px-5 py-2.5 font-mono text-[9px] uppercase tracking-[0.26em] text-foreground/90 backdrop-blur-sm transition-colors hover:bg-[rgba(3,8,22,0.92)] hover:text-white"
        >
          Look + Fit Config
        </button>
      )}

      <VibeSettings
        key={vibeSettingsOpen ? "vibe-open" : "vibe-closed"}
        open={vibeSettingsOpen}
        onClose={() => setVibeSettingsOpen(false)}
        profile={vibeProfile}
        onSave={handleSaveVibe}
      />
    </div>
  );
}
