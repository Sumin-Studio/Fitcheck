"use client";

import { useState, useCallback, useEffect } from "react";
import { AnimatePresence } from "framer-motion";
import type { AppState, AnalysisResult, VibeProfile } from "@/lib/types";
import { getMockAnalysis } from "@/lib/mock-data";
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

function loadVibeProfile(): VibeProfile {
  if (typeof window === "undefined") return { description: "", referenceImages: [] };
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { description: "", referenceImages: [] };
}

export default function Home() {
  const { videoRef, status: cameraStatus, error: cameraError } = useCamera();

  const [appState, setAppState] = useState<AppState>("camera");
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [vibeSettingsOpen, setVibeSettingsOpen] = useState(false);
  const [vibeProfile, setVibeProfile] = useState<VibeProfile>({
    description: "",
    referenceImages: [],
  });

  const cameraActive = cameraStatus === "active";

  // Pose detection — runs when camera is active, provides bounding boxes
  const { boxes, ready: poseReady } = usePoseDetection({
    videoRef,
    enabled: cameraActive,
  });

  // Gesture triggered callback — fires when peace sign held for 1.5s
  const handleGestureTriggered = useCallback(() => {
    if (appState !== "camera") return;
    setTimeout(() => setAppState("analyzing"), 400);
  }, [appState]);

  // Gesture detection — runs only in camera state
  const {
    gestureState,
    holdProgress,
    ready: gestureReady,
    reset: resetGesture,
  } = useGestureDetection({
    videoRef,
    enabled: cameraActive && appState === "camera",
    onTriggered: handleGestureTriggered,
  });

  // Video dimensions for detection canvas coordinate mapping
  const videoWidth = videoRef.current?.videoWidth ?? 0;
  const videoHeight = videoRef.current?.videoHeight ?? 0;

  // Load vibe profile from localStorage
  useEffect(() => {
    setVibeProfile(loadVibeProfile());
  }, []);

  // Reset gesture detection when returning to camera
  useEffect(() => {
    if (appState === "camera") {
      resetGesture();
    }
  }, [appState, resetGesture]);

  const handleFallbackCapture = useCallback(() => {
    if (appState !== "camera") return;
    setAppState("analyzing");
  }, [appState]);

  const handleAnalysisComplete = useCallback(() => {
    const result = getMockAnalysis();
    setAnalysisResult(result);
    setAppState("results");
  }, []);

  const handleRetry = useCallback(() => {
    setAnalysisResult(null);
    setAppState("camera");
  }, []);

  const handleSaveVibe = useCallback((profile: VibeProfile) => {
    setVibeProfile(profile);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {}
  }, []);

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* z-0: Persistent camera — always on */}
      <CameraBackground
        videoRef={videoRef}
        status={cameraStatus}
        error={cameraError}
      />

      {/* z-10: Red bounding boxes around clothing regions */}
      <DetectionCanvas
        boxes={boxes}
        videoWidth={videoWidth}
        videoHeight={videoHeight}
      />

      {/* z-15: Zoomed crop thumbnails of detected clothing */}
      <CropInsets boxes={boxes} videoRef={videoRef} />

      {/* z-20: Ambient HUD — always visible */}
      <HudOverlay />

      {/* z-20: Gesture prompt — visible in camera state */}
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

      {/* z-25: Analyzing overlay — semi-transparent on camera */}
      <AnimatePresence>
        {appState === "analyzing" && (
          <AnalyzingOverlay onComplete={handleAnalysisComplete} />
        )}
      </AnimatePresence>

      {/* z-30: Results HUD — scores overlaid on camera */}
      <AnimatePresence>
        {appState === "results" && analysisResult && (
          <ResultsHud result={analysisResult} onRetry={handleRetry} />
        )}
      </AnimatePresence>

      {/* Vibe config button — top right, above HUD */}
      <button
        onClick={() => setVibeSettingsOpen(true)}
        className="fixed top-2 right-24 z-30 font-mono text-[8px] text-foreground/30 hover:text-foreground/60 transition-colors uppercase tracking-wider pointer-events-auto"
      >
        [VIBE]
      </button>

      {/* z-50: Vibe settings panel */}
      <VibeSettings
        open={vibeSettingsOpen}
        onClose={() => setVibeSettingsOpen(false)}
        profile={vibeProfile}
        onSave={handleSaveVibe}
      />
    </div>
  );
}
