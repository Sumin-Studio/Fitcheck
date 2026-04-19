# Fit Check — Next Steps

## Context for the Next Agent

### What is this?
Fit Check is an iPad-first web app that acts as a fashion surveillance scanner. It uses a persistent, always-on webcam feed as the full-screen background, tracks the user's body with red bounding boxes around clothing regions, and lets the user trigger an AI outfit analysis by holding a peace sign gesture for 1.5 seconds. All UI is rendered as HUD overlays on top of the live camera — there is no traditional page layout. The aesthetic is inspired by military/surveillance targeting systems crossed with fashion editorial.

### Tech Stack
- **Next.js 16** (App Router, Turbopack) + **React 19**
- **Tailwind CSS v4** (note: uses `@theme inline` syntax, not `tailwind.config.ts`)
- **Framer Motion** for animations
- **MediaPipe Tasks Vision** (`@mediapipe/tasks-vision`) for body tracking and gesture recognition
- **shadcn/ui** for base components (mostly unused — the UI is custom HUD overlays)
- **Press Start 2P** (pixel font for headings/scores) + **Geist Mono** (body/data text)
- Package manager: **npm** (not pnpm)

### How it Works — State Machine
Single-page app (`app/page.tsx`) with three states:
1. **`camera`** — Live webcam feed with body tracking boxes, crop insets, HUD overlay, and gesture prompt. User holds peace sign to trigger scan, or taps "or tap to scan" fallback.
2. **`analyzing`** — Semi-transparent overlay on camera with cycling status messages and progress bar. Camera stays running behind. Auto-completes after 3.2s.
3. **`results`** — Category scores appear as stacked HUD readouts (left side), commentary (right side), and a dramatic center rank reveal. Camera still running behind. "CHECK AGAIN" button returns to camera state.

### Architecture — Layer Stack
All UI is a flat stack of independently mounted overlays. No `AnimatePresence mode="wait"`. Each layer is its own `AnimatePresence`:
```
z-0    CameraBackground     Always on. Full-screen <video> with warm CSS filter.
z-10   DetectionCanvas      <canvas> drawing red bounding boxes + corner accents + ID labels.
z-[15] CropInsets           Zoomed thumbnails of detected clothing regions (torso, lower, feet).
z-20   HudOverlay           Always visible. Top bar, scrolling data codes, corner brackets, system label.
z-20   GesturePrompt        Bottom-center. Peace sign icon + SVG progress ring + tap fallback.
z-[25] AnalyzingOverlay     Conditional. Semi-transparent scanning overlay.
z-30   ResultsHud           Conditional. Scores + rank as HUD elements.
z-50   VibeSettings         Slide-in panel for reference images and vibe description.
```

### File Map

**`app/`**
- `layout.tsx` — Root layout. Loads Press Start 2P + Geist Mono via `next/font/google`. Sets `overflow-hidden` on body, disables user scaling.
- `page.tsx` — Main page. Flat layer stack assembling all components. State machine (`camera` → `analyzing` → `results`). Wires `useCamera`, `usePoseDetection`, `useGestureDetection` hooks.
- `globals.css` — Tailwind v4 config. Red accent theme (`--primary: #ef4444`), warm cream text (`--foreground: #f5f0e8`). Custom animations: `scan-sweep`, `pulse-glow`, `flicker`, `lock-flash`, `blink-cursor`, `data-scroll`.

**`hooks/`**
- `use-camera.ts` — Manages `getUserMedia` lifecycle. Returns `videoRef`, `status` ("requesting" | "active" | "error"), `error`. Stream never cleaned up until page unload. 10s timeout for headless environments.
- `use-pose-detection.ts` — Runs `PoseLandmarker` on every frame via `requestAnimationFrame`. Stores landmarks in ref, throttles `setState` to ~15fps. Returns `boxes: DetectionBox[]` and `ready: boolean`.
- `use-gesture-detection.ts` — Runs `GestureRecognizer` every 3rd frame (~10fps). Detects "Victory" gesture, manages hold timer (1.5s), calls `onTriggered` callback. Returns `gestureState`, `holdProgress`, `ready`, `reset()`.

**`lib/`**
- `types.ts` — Core types: `AppState`, `CategoryResult`, `AnalysisResult`, `DetectionBox`, `GestureState`, `RANK_TIERS`, `getRank()`, `calculateOverallScore()`.
- `mediapipe.ts` — Singleton factory for `PoseLandmarker` (lite model, GPU) and `GestureRecognizer` (GPU). Loads WASM from CDN. Both models shared across hooks.
- `detection-boxes.ts` — Pure function: pose landmarks → `DetectionBox[]`. Maps shoulders/hips → torso, hips/knees → lower, ankles/feet → feet. Generates stable ID codes per region.
- `gesture.ts` — Pure function: `GestureRecognizerResult` → `boolean`. Checks for "Victory" category with ≥0.65 confidence.
- `mock-data.ts` — Three preset result sets with scores and witty commentary. `getMockAnalysis()` returns random results. **This is what needs to be replaced with real AI.**
- `utils.ts` — shadcn `cn()` utility.

**`components/`**
- `camera-background.tsx` — Full-screen `<video>` with warm film filter (`sepia(0.12) contrast(1.05) brightness(1.02) saturate(1.1)`), mirrored for selfie. Shows requesting/error states.
- `detection-canvas.tsx` — `<canvas>` overlay drawing red bounding boxes with corner accents and ID label tags. Handles selfie-mirror coordinate mapping and `object-cover` scaling.
- `crop-insets.tsx` — Extracts zoomed thumbnails from video at detected clothing regions. Updates at ~5fps. Renders as small bordered thumbnails with label tags.
- `hud-overlay.tsx` — Ambient surveillance data. Top bar with tracking codes + live timestamp. Right-side scrolling data codes (CSS `data-scroll` animation). Corner frame brackets. Bottom tracking widget. System label.
- `gesture-prompt.tsx` — SVG circular progress ring (fills as peace sign is held). Peace sign emoji as center icon with state-dependent animations. "or tap to scan" fallback button.
- `analyzing-overlay.tsx` — Semi-transparent (`bg-black/50 backdrop-blur-sm`). Cycling status messages ("SCANNING THREADS", "ANALYZING SILHOUETTE", etc.), horizontal scan sweep line, progress bar. Auto-completes after 3.2s.
- `results-hud.tsx` — Left side: category scores as stacked stat readouts with flickering `ScoreCounter` component and mini bars. Right side: commentary quotes revealed sequentially. Center: rank letter with dramatic scale/rotate animation and color glow. Bottom: "CHECK AGAIN" retry button.
- `vibe-settings.tsx` — Slide-in panel. Textarea for vibe description, preset buttons, reference image upload (max 6). Persists to localStorage.

### Key Patterns to Know
- **Landmarks in refs, not state** — Pose detection runs at 30fps. Raw landmarks are stored in `useRef` to avoid 30fps React re-renders. Only the derived `DetectionBox[]` is put in state, throttled to ~15fps.
- **Selfie mirror** — Video is `scaleX(-1)`. Detection canvas mirrors X coordinates (`1 - x - width`) to match.
- **Object-cover mapping** — Detection canvas computes the video's rendered size/offset for object-cover scaling so bounding boxes align correctly.
- **Stable codes** — Bounding box ID codes (`#XXXXX//`) are generated once per region and cached so they don't flicker every frame.
- **No AI yet** — `getMockAnalysis()` returns random mock data. The `AnalysisResult` interface is the contract for real AI integration.

### Design Tokens (in globals.css)
```
--background: #0a0a0a
--foreground: #f5f0e8
--primary: #ef4444 (red — accent, borders, highlights)
--muted-foreground: #a09080
--border: rgba(239, 68, 68, 0.25)
--radius: 0.125rem (sharp corners)
```

### How to Run
```bash
cd fitcheck
npm install
npm run dev       # http://localhost:3000
npm run build     # Production build (verified clean)
```
Requires a device with a webcam. Grant camera access when prompted. iPad landscape (1366x1024) is the target resolution.

---

## Next Steps

### 1. Hand Gesture Tracking Visualization
Draw the MediaPipe hand landmark skeleton (21 points + connections) on the detection canvas when a hand is detected. Shows the user real-time feedback that their hand is being tracked — lines light up as the peace sign is recognized and held. Should use the same red accent color, with brighter/thicker lines when the Victory gesture is actively detected.

**Implementation notes:**
- `GestureRecognizer` already returns `landmarks` in its result (hand landmarks, separate from pose landmarks)
- Pass hand landmarks from `use-gesture-detection.ts` up to page, then down to `detection-canvas.tsx`
- Draw 21 points + the standard MediaPipe hand connection pairs
- Use dimmer red when hand is detected but not in Victory pose, bright red when Victory is active

### 2. Connection Lines (Boxes → Crop Insets)
Add thin red lines connecting each bounding box to its corresponding crop inset thumbnail pinned to the frame edge. Matches the reference image aesthetic — creates the "targeting system" feel.

### 3. Color Palette Swatches
Extract dominant colors from detected clothing regions and display as small swatches in the HUD (bottom-left). Use canvas pixel sampling from the crop regions.

### 4. Visibility-Change Handler
Pause PoseLandmarker and GestureRecognizer when the browser tab is hidden or the app is backgrounded. Resume on focus. Saves GPU/battery on iPad.

### 5. Real AI Integration
Replace `getMockAnalysis()` with an actual vision model call. Capture a frame from the video, send to GPT-4o or Claude with the vibe profile context, parse structured scores + commentary back into the existing `AnalysisResult` format.

### 6. Weather API
Fetch real Sydney weather data (temperature, conditions) and pass to the AI so the "Weather Fit" category score is based on actual conditions. Display current temp somewhere in the HUD.

### 7. Deploy to Vercel
Push to GitHub, deploy via Vercel CLI. Add Supabase env vars if needed for future features (auth, saved fits history).

### 8. Fine-Tuning (Post Real-Device Testing)
- Bounding box sizing and padding around clothing regions
- Crop inset positioning and update frequency
- Gesture hold duration (currently 1.5s — may need adjustment)
- Warm film filter intensity
- HUD element sizing at iPad landscape (1366x1024)
- Performance profiling — ensure 30fps with both ML models running
