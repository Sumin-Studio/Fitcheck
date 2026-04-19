# Fit Check — Design

## Visual Direction
Fashion surveillance scanner aesthetic — warm film-tone camera feed with red detection overlays, ID codes, and crop insets. The app looks like a high-tech fashion analysis system: always-on camera with body tracking bounding boxes, HUD data readouts, and scores revealed as overlay elements. Think military targeting system meets fashion editorial. The camera IS the app — it never stops.

## Colour Palette
- Background: `--background` — #0a0a0a
- Foreground: `--foreground` — #f5f0e8 (warm cream)
- Primary/Accent: `--primary` — #ef4444 (red)
- Muted text: `--muted-foreground` — #a09080 (warm gray)
- Border: `--border` — rgba(239, 68, 68, 0.25) (red tint)
- Card/panels: `--card` — rgba(0, 0, 0, 0.6)
- Film filter on camera: `sepia(0.12) contrast(1.05) brightness(1.02) saturate(1.1)`
- Rank SS: #fbbf24 (gold)
- Rank S: #a78bfa (violet)
- Rank A: #ef4444 (red)
- Rank B: #60a5fa (blue)
- Rank C: #fb923c (orange)
- Rank D: #f87171 (light red)

## Typography
- Pixel headings: Press Start 2P — titles, scores, rank letters, key labels
- Body/monospace: Geist Mono — commentary, data codes, HUD text, status messages
- Dense small text (7-10px) for ambient data codes

## Spacing & Radius
- Base unit: 4px (Tailwind default scale)
- Border radius: near-zero (`--radius: 0.125rem`) for sharp, technical feel
- Overlays use `bg-black/50 backdrop-blur-sm`

## Architecture — Layer Stack
The UI is a flat stack of overlays on the persistent camera feed:
```
z-0    CameraBackground    <video> always on, warm CSS filter, full-screen
z-10   DetectionCanvas     <canvas> red bounding boxes around clothing regions
z-[15] CropInsets          Zoomed thumbnails of detected clothing areas
z-20   HudOverlay          Top bar, side data codes, corner brackets — always visible
z-20   GesturePrompt       Bottom-center peace sign instruction + progress ring
z-[25] AnalyzingOverlay    Semi-transparent scanning state (conditional)
z-30   ResultsHud          Category scores + rank as HUD elements (conditional)
z-50   VibeSettings        Slide-in panel
```

## Key Components
- **CameraBackground**: Full-screen `<video>` with warm film filter, never unmounts
- **DetectionCanvas**: Red bounding boxes around torso/lower/feet with corner accents and ID labels
- **CropInsets**: Zoomed thumbnails extracted from video at detected clothing regions
- **HudOverlay**: Ambient data — top bar (codes, timestamp), right-side scrolling data codes, corner frame brackets, system label
- **GesturePrompt**: Peace sign instruction with SVG progress ring, tap fallback
- **AnalyzingOverlay**: Semi-transparent overlay with cycling status messages and progress bar
- **ResultsHud**: Category scores as stacked stat readouts (left), commentary (right), center rank reveal
- **VibeSettings**: Slide-in panel for reference images and vibe description

## Interactions
- **Peace sign gesture**: Hold victory sign for 1.5s to trigger scan (MediaPipe GestureRecognizer)
- **Tap fallback**: "or tap to scan" button if gesture fails
- **Score reveal**: Sequential category animation with flickering score counter
- **Rank reveal**: Dramatic scale/rotate entrance with color glow

## ML Models (MediaPipe)
- **PoseLandmarker** (lite, GPU): Every frame — body tracking for bounding boxes
- **GestureRecognizer** (GPU): Every 3rd frame — peace sign detection

## Screens
- `/` — Single-page app, single state machine:
  1. **Camera** (idle): Live feed + HUD + detection boxes + gesture prompt
  2. **Analyzing**: Semi-transparent overlay on camera with progress
  3. **Results**: Scores + rank as HUD overlays on camera, retry button
