# Workout App — Home screen build spec (Soft style)

Dec 3, 2026 · @SJ

## Overview

Restyle the existing Home screen to the "3 · Soft" design: Material 3 Expressive (rounded, tonal, playful) with the body figure styled like "1 · Pulse" (saturated colours that glow in dark mode), plus state animations on the figure and tiles.

This is a visual and interaction change only. Data, navigation and the Muscle screen stay as already built.

## Changes at a glance

| Area | Current app | Redesign |
| --- | --- | --- |
| Look | Flat dark M3 cards, square-ish | M3 Expressive: plum/lavender palette, 28–40 dp radii, Outfit font |
| Header | "Last 7 days" card with a 3-colour legend | Three stat bubbles: sets this week, behind count, Zone 2 minutes |
| Body figure | Blocky geometric regions filled bottom-up | Anatomical silhouette; colour = recency, brightness = volume; glow in dark |
| Figure panels | Plain card | Each figure on its own deep panel (near-black in dark) |
| Legend | Separate top card | Three chips under the figures: Hot, Warm, Ready |
| Muscle tiles | 3×3 grid, big, clipped, BEHIND chip | 3×3 tonal tiles coloured by state, progress ring, status icon, sorted by gap |
| Bottom | Tonight strip only | Tonight pill + Cardio and Stretch buttons |
| Motion | None | Recovering: marching outline. Ready: periodic bounce. Tile spinner for recovering |

## New derived values

Compute these from the data the app already has (days since last worked, sets this week, weekly target).

| Value | Rule |
| --- | --- |
| `state` | `never` if never trained; `just` if 0–1 days; `recov` if 2–4 days; `rest` if 5+ days |
| `pct` | sets ÷ target (can exceed 1) |
| `behind` | `pct < 0.5` and group is not Calves |
| `over` | sets > target; show `+N over` where N = sets − target |
| Tile order | Calves last; everything else by `pct` ascending (furthest behind first) |
| Header totals | sum of sets / sum of targets; behind count = number of `behind` groups |
| Figure fill opacity | `never`: 0.08; otherwise 0.14 + 0.86 × min(pct, 1) |

## Theme tokens

Replace the current theme with these. Font: Outfit (400–800) via `@expo-google-fonts/outfit`; use tabular numerals for all counts.

| Token | Dark | Light | Used for |
| --- | --- | --- | --- |
| bg | #16121E | #F6F1FF | Screen background |
| card | #221C2D | #FFFFFF | Figure card, Zone 2 bubble, Cardio/Stretch |
| card2 | #30283F | #EEE6FF | Legend chips |
| fig | #0D0A12 | #F6F1FF | Panel behind each figure |
| on | #F3ECFF | #1D1530 | Main text; Tonight pill background |
| onVariant | #CABFDE | #584C6E | Secondary text |
| accent | #CBB8FF | #6B4FD8 | Sets bubble, selection outline, Tonight arrow |
| onAccent | #2A1A4D | #FFFFFF | Text on accent |
| errorContainer / on | #8C1D18 / #FFDAD6 | #FFDAD6 / #7A0F0A | Behind bubble |
| justC / onJustC | #5C2D1C / #FFDBCC | #FFDCCD / #4A1800 | Just-trained tile |
| recovC / onRecovC | #4A3B00 / #FFE9A8 | #FFEDB0 / #3A2D00 | Recovering tile |
| restC / onRestC | #14365A / #D3E6FF | #D6E7FF / #002E5C | Rested tile |
| neverC / onNeverC | #2F2839 / #DCD3E8 | #EDE7F5 / #3A3148 | Never-trained tile |
| track | rgba(255,255,255,.18) | rgba(0,0,0,.12) | Ring track |
| figure just | #FF5A1F | #E04A10 | Figure + Hot legend dot |
| figure recov | #FFC400 | #E0A400 (legend #C99300) | Figure + Warm legend |
| figure rest | #3DA5FF | #1F72D6 | Figure + Ready legend |
| figure never | #6A6475 | #8A8496 | Never-trained muscles |
| figure silhouette | #231D2C | #E4DEEE | Body base shape |
| recovering outline | #FFE699 | #8A6200 | Marching outline (see Animations) |
| figure selected stroke | #CBB8FF | #6B4FD8 | Tapped muscle |

## New layout, top to bottom

Screen padding 10 dp, 8 dp gap between blocks. Sizes are for a 390 × 844 dp screen.

1. **Stat bubbles row**: three cards in a grid, widths 1.3 : 1 : 1, 8 dp gap.
   - Sets: accent background, "34.5 / 82" (28 sp, weight 800, the "/ 82" at 15 sp), caption "sets this week". Corner radii 28/28/28/10.
   - Behind: errorContainer, the count (28 sp) and "behind". Radius 28.
   - Zone 2: card colour, "40/150", caption "Zone 2 min". Radius 28.
2. **Figure card**: card colour, radius 40, height 300, padding 10.
   - Two panels side by side (front, back), each 172 × 248, radius 36, `fig` colour, figure drawn 166 × 240 inside.
   - A small pill label straddles each panel's bottom edge (6 dp below it): "Front" / "Back", `on` background, `bg` text, 12 sp bold.
   - Under the panels, centred legend chips (card2, radius 12): "Hot · 0–1d" with a glowing dot, "Warm · 2–4d" with the spinner icon, "Ready · 5d+" with the ringed dot.
3. **Muscle tiles**: 3 × 3 grid, 8 dp gap (details in Tiles section).
4. **Bottom actions** pinned to the bottom (`marginTop: auto`).
   - Tonight pill: full width, 60 dp tall, radius 32, `on` background with `bg` text. Left: "Tonight · Arms" (12 sp) over "9 sets · 4 min" (20 sp). Right: 40 dp accent circle with a chevron.
   - Cardio and Stretch: two buttons in a row, card colour, 52 dp, radius 28, icon + label (16 sp).

## Body figure

Replace the blocky figure with an anatomical one drawn in `react-native-svg`, viewBox `0 0 200 420`, one component used twice (`side="front" | "back"`). The exact path data is under Figure path data at the end of this doc.

- **Silhouette**: one body-outline path (fill and stroke = silhouette colour, stroke 8, round joins), plus head, neck, hands and feet as plain shapes in the same colour.
- **Regions**: front shows Shoulders, Chest, Core (abs + both obliques), Arms (upper + forearms), Quads, Calves. Back shows Back (traps, both lats, lower back), Shoulders, Arms, Glutes, Hamstrings, Calves. Each group is a `<G>` so one tap target covers all its parts.
- **Encoding**: fill colour = state (figure just/recov/rest/never), fill opacity from the New derived values table. Stroke = same state colour at full strength, 1.6 wide. Calves always have a `3 3` dashed stroke.
- **Glow (dark theme only)**: wrap each muscle group in a filter that merges a Gaussian blur (stdDeviation 3.5) under the original shape. If SVG filters are too slow on device, use a blurred duplicate of the group at about 50% opacity underneath instead.
- **Selection**: tapping a muscle selects it. Selected stroke = accent (#CBB8FF dark / #6B4FD8 light), 3.5 wide, and its animation stops. The matching tile gets a 3 dp accent outline, offset 2 dp.

## Animations

Use Reanimated (`useSharedValue` + `withRepeat`). Check `AccessibilityInfo.isReduceMotionEnabled()` (or Reanimated's `useReducedMotion`) and render everything static when it is on.

| Where | State | Effect | Timing |
| --- | --- | --- | --- |
| Figure | Recovering (2–4 d) | Outline becomes dashed (8 on, 4 off), 3.6 wide, round caps, colour #FFE699 dark / #8A6200 light; dashes march around the edge (`strokeDashoffset` 0 → −24) | 1.3 s loop, linear |
| Figure | Ready (5+ d) | Bounce around the group's own centre: scale 1 → 1.08 → 0.98 → 1.03 → 1, rest of the cycle still | 2.8 s loop; bounce runs from 60% to 92% of the cycle |
| Figure | Just trained, never | Static | — |
| Figure | Selected muscle | Static, whatever its state | — |
| Tile + legend | Recovering | 12 dp spinner: ring with 2.5 dp stroke, right quarter transparent, rotating | 1.4 s per turn, linear |
| Tile + legend | Ready | Static 9 dp dot with a 1.5 dp ring around it, 2 dp gap | — |
| Tile | Just trained | Static 12 dp filled dot | — |
| Tile | Never | Static 12 dp dashed ring, 70% opacity | — |

Rejected during review, do not build: an opacity "breathing" fade on recovering muscles or rings, and expanding ripple bubbles on ready dots.

## Muscle tiles

Replace the current tiles (and their BEHIND chips) with these. Each tile is a pressable that opens the muscle group screen, minimum height 84 dp, padding 9 × 12 dp.

- **Colour**: background = that state's container token (justC, recovC, restC, neverC), all text and icons = its matching "on" token.
- **Shape**: corner radii cycle by position so the grid feels playful: tile 1 = 28/28/28/10, tile 2 = 28 all round, tile 3 = 10/28/28/28, then repeat.
- **Row 1**: muscle name (15 sp, weight 700) on the left, the state icon from the Animations table on the right.
- **Row 2**: a 30 dp progress ring (radius 14, stroke 6, round cap, track = `track` token, arc = current text colour, starts at 12 o'clock, fills min(pct, 1)), then the count "9" (19 sp, 800) with "/12" (13 sp, 600, 75% opacity).
- **Row 3** (12 sp, 85% opacity): behind → "↓ behind · 6 days ago"; over target → "+2 over · today"; otherwise the plain time ("Yesterday", "5 days ago", "Never"; Calves never trained → "Low priority").
- **Selected**: 3 dp accent outline, offset 2 dp, synced with the figure selection.

## Done when

- [ ] Home matches the layout above in both themes, with no text sitting on the bare background
- [ ] All 9 tiles plus the bottom actions fit on a 390 × 844 dp screen without scrolling
- [ ] Tapping a muscle on either figure highlights it and its tile; tapping a tile opens that group
- [ ] Tiles sort furthest-behind first, with Calves last and never marked behind
- [ ] Recovering muscles show the marching outline; ready muscles bounce; others are still
- [ ] Glow shows in dark mode only and holds 60 fps on the phone
- [ ] Reduce-motion turns off every animation

## Figure path data

viewBox `0 0 200 420`. Each line is one path; group lines by muscle into one `<G>`.

```
SILHOUETTE (both sides)
M72 70 C58 70 44 78 42 96 L38 160 L29 226 L38 236 L50 174 L60 128 L66 200 L69 300 L71 392 L93 392 L96 310 L100 232 L104 310 L107 392 L129 392 L131 300 L134 200 L140 128 L150 174 L162 236 L171 226 L162 160 L158 96 C156 78 142 70 128 70 Z
head ellipse cx100 cy32 rx19 ry23 · hands ellipses (31,232) (169,232) rx7 ry10 · feet ellipses (80,398) (120,398) rx10 ry5
neck front M91 54 L109 54 L111 68 L89 68 Z · neck back M91 54 L109 54 L111 64 L89 64 Z

FRONT
shoulders  M78 74 C62 72 48 80 45 98 C44 106 47 112 52 114 C56 102 64 92 76 88 Z
           M122 74 C138 72 152 80 155 98 C156 106 153 112 148 114 C144 102 136 92 124 88 Z
chest      M99 78 L80 78 C72 82 66 94 64 106 C66 116 76 122 88 122 C94 122 98 118 99 114 Z
           M101 78 L120 78 C128 82 134 94 136 106 C134 116 124 122 112 122 C106 122 102 118 101 114 Z
core       M84 126 C88 124 112 124 116 126 C120 150 120 180 114 200 C108 206 92 206 86 200 C80 180 80 150 84 126 Z
           M66 118 C70 124 76 128 81 130 C79 156 81 180 83 198 C76 194 70 184 68 170 C64 150 64 132 66 118 Z
           M134 118 C130 124 124 128 119 130 C121 156 119 180 117 198 C124 194 130 184 132 170 C136 150 136 132 134 118 Z
arms       M50 118 C44 130 42 146 42 160 C42 166 48 168 52 166 C56 152 60 136 62 122 C58 116 54 114 50 118 Z
           M150 118 C156 130 158 146 158 160 C158 166 152 168 148 166 C144 152 140 136 138 122 C142 116 146 114 150 118 Z
           M42 172 C38 186 34 202 32 216 C32 222 38 224 42 220 C46 206 50 190 52 174 C49 170 45 170 42 172 Z
           M158 172 C162 186 166 202 168 216 C168 222 162 224 158 220 C154 206 150 190 148 174 C151 170 155 170 158 172 Z
quads      M74 210 C68 236 68 268 72 296 C74 304 80 306 86 304 C94 294 98 270 98 246 C98 230 97 220 96 212 Z
           M126 210 C132 236 132 268 128 296 C126 304 120 306 114 304 C106 294 102 270 102 246 C102 230 103 220 104 212 Z
calves     M74 320 C70 336 72 360 76 384 C78 390 84 390 86 384 C90 360 92 336 88 320 C84 316 78 316 74 320 Z
           M126 320 C130 336 128 360 124 384 C122 390 116 390 114 384 C110 360 108 336 112 320 C116 316 122 316 126 320 Z

BACK (arms: same 4 paths as front)
back       M88 64 C94 70 106 70 112 64 L128 76 C116 80 108 86 100 94 C92 86 84 80 72 76 Z
           M72 84 C66 100 66 124 70 146 C76 162 86 174 98 182 L98 102 C90 94 80 88 72 84 Z
           M128 84 C134 100 134 124 130 146 C124 162 114 174 102 182 L102 102 C110 94 120 88 128 84 Z
           M82 176 C88 184 95 190 100 192 C105 190 112 184 118 176 L118 200 C112 204 88 204 82 200 Z
shoulders  M70 76 C58 76 48 84 45 98 C44 106 47 112 52 114 C56 102 62 92 70 86 Z
           M130 76 C142 76 152 84 155 98 C156 106 153 112 148 114 C144 102 138 92 130 86 Z
glutes     M99 206 L82 206 C72 212 68 228 71 242 C76 254 88 258 99 252 Z
           M101 206 L118 206 C128 212 132 228 129 242 C124 254 112 258 101 252 Z
hamstrings M71 254 C69 272 71 290 75 302 C79 308 88 308 92 302 C96 290 98 274 98 260 C89 264 79 262 71 254 Z
           M129 254 C131 272 129 290 125 302 C121 308 112 308 108 302 C104 290 102 274 102 260 C111 264 121 262 129 254 Z
calves     M72 320 C65 334 65 352 71 368 C75 380 81 388 86 384 C92 366 94 340 90 322 C86 314 76 314 72 320 Z
           M128 320 C135 334 135 352 129 368 C125 380 119 388 114 384 C108 366 106 340 110 322 C114 314 124 314 128 320 Z
```
