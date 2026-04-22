# Fitcheck Design System

## Aesthetic

Retro-futuristic surveillance terminal. Dark, minimal, monochromatic with a single electric-blue accent. CRT-inspired effects (phosphor glow, scan sweep, vignette) ground everything in a lo-fi tech aesthetic. Glass panels float over a camera feed.

---

## Color

| Token | Value | Role |
|---|---|---|
| `background` | `#05070c` | Body / base layer |
| `foreground` | `#f8fbff` | Primary text (cool white) |
| `primary` | `#0035e8` | Accent, labels, focus rings, glow source |
| `card` | `rgba(3,8,22,0.84)` | Floating panels |
| `popover` | `rgba(3,8,22,0.92)` | Dense modals |
| `border` | `rgba(255,255,255,0.18)` | Default panel borders |
| `muted-foreground` | `#9aa4b5` | Secondary / disabled text |

**Rules:**
- One accent color only: `#0035e8`. It appears on labels, chips, focus rings, interactive elements.
- Red, green, orange, and other hues are not part of the palette. Error states use blue tones, not red.
- Text opacity is the primary way to express hierarchy: `/96` (primary) → `/72` → `/52` → `/40` → `/36`.
- Border opacity: `white/14`–`white/25` for panel dividers; `white/90` reserved for high-contrast targeting UI only (crop frames, bounding boxes).

---

## Typography

Two fonts, strictly separated by function:

| Font | Variable | Purpose |
|---|---|---|
| **Geist Mono** | `font-mono` | All body text, labels, UI copy |
| **Press Start 2P** | `font-[var(--font-pixel)]` | Impact moments: scores, ranks, time display |

**Rules:**
- `uppercase` on nearly all labels.
- Letter-spacing `tracking-[0.22em]`–`tracking-[0.34em]` — always wide.
- Font sizes: `text-[7px]`–`text-[14px]` for labels; pixel font scales higher for display use.
- No serif, no display sans, no system font.

---

## Border Radius

`--radius: 0.125rem` (2px). Effectively square. The system is intentionally sharp.

- `rounded` / `rounded-sm` → 2px or less
- `rounded-full` → circles only (slider thumbs, icon badges)
- `rounded-xl` and above → not used in this system

---

## Borders & Opacity Scale

Panel borders use low-opacity white, not solid colors:

| Context | Class |
|---|---|
| Standard panel divider | `border-white/14`–`border-white/25` |
| Secondary / subtle | `border-foreground/16` |
| High-contrast UI indicator (crop frame, bbox) | `border-white/90` |
| Dashed upload target | `border-dashed border-white/22` |

---

## Backgrounds & Glass

Panels are semi-transparent with backdrop blur:

- Float panels: `bg-black/28`–`bg-black/32 backdrop-blur`
- Card panels: `bg-[rgba(3,8,22,0.84)]`
- Modal backdrops: `bg-[rgba(3,8,22,0.68)] backdrop-blur-[2px]`
- Blue chips/labels: `bg-[#0035e8]/70`
- Subtle fill: `bg-white/4`–`bg-white/8`

---

## Animation

| Effect | Implementation |
|---|---|
| Scan line sweep | `.scan-sweep` — vertical top→bottom, 4s loop |
| Phosphor pulse | `.pulse-glow` — box-shadow bloom, 2s loop |
| CRT flicker | `.flicker` — rapid opacity oscillation, 0.1s |
| Cursor blink | `.blink-cursor::after` — "█" character, 1s step-end |
| Lock flash | `.lock-flash` — blue bg flash, 0.4s forwards |
| Panel entry | Framer Motion spring: `damping 30, stiffness 300` |
| Fade entry | `duration: 0.22, opacity 0→1` |

Framer Motion handles all enter/exit transitions. CSS keyframes handle ambient/looping effects.

---

## Z-Index Layering

| Layer | z-index | Component |
|---|---|---|
| Camera feed | 0 | `camera-background` |
| Detection canvas | 10 | `detection-canvas` |
| Crop insets | 15 | `crop-insets` |
| HUD / gesture | 20 | `hud-overlay`, `gesture-prompt` |
| Analyzing overlay | 25 | `analyzing-overlay` |
| Results panel | 30 | `results-hud` |
| Settings backdrop | 40 | `vibe-settings` backdrop |
| Settings panel | 50 | `vibe-settings` panel |
| Vignette | 9998 | `body::before` |

---

## Spacing

No custom scale — standard Tailwind spacing used consistently:
- Gaps: `gap-1`–`gap-4`
- Padding: `px-5 py-4` for panel headers/footers; `px-5 py-5` for scrollable content
- Component internal padding: `p-3`–`p-5`
