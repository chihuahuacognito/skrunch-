# Soft-style Home Redesign Implementation Plan

**Date**: 2026-12-03
**Content Type**: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle Home to the "3 · Soft" design (stat bubbles, anatomical glowing figure, state-coloured tiles, Tonight pill, state animations) and move the whole app onto the Soft palette and Outfit font.

**Architecture:** The theme swap happens in `src/theme/tokens.ts`. Existing token names keep their meaning and get Soft values, so every other screen restyles without layout changes. Home's derived values (sort order, notes, opacity, totals) are pure functions in `src/features/home/derive.ts`. The figure becomes an anatomical SVG (`src/features/body/anatomy.ts` + `BodyFigure.tsx`), animated with Reanimated `useAnimatedProps`. Every animation is gated by one `useMotion()` hook.

**Tech Stack:** Expo SDK 58, React Native, react-native-svg 15.16, Reanimated 4.7.1, `@expo-google-fonts/outfit` + `expo-font`, jest-expo + RNTL 14.

**Spec:** `docs/Workout App — Home screen build spec (Soft style).md`

**Branch:** `feat/soft-home` from `main`. Commit the spec file in Task 1.

## Owner decisions (2026-12-03, override the spec)

- Dark theme only. Build only the spec's Dark column. Keep `app.json` `userInterfaceStyle: "dark"`.
- The Sets bubble opens History. During a deload week its caption reads `deload week` instead of `sets this week`.
- The Tonight pill only shows once `tonight.sets > 0`. It reads `Tonight · <group>` or `Tonight · <group> +N`, and tapping it opens that group.
- The Soft palette, Outfit font and radii apply to every screen through the tokens. Screens other than Home keep their layouts.
- The group screen layout is unchanged. The `Quads · interactive-html/` folder is the same mockup as `docs/design/muscle-screen-quads/`.

## Builder calls (owner may overrule)

1. **BEHIND keeps the builder rule** in `src/builder/status.ts`: not Calves, target >= 6, sets < 50% of target. The spec says `pct < 0.5` and not Calves. These differ only when target < 6, and the builder rule was tuned on purpose.
2. **The figure selects, a tile opens** (spec "Done when"). A second tap on the already-selected muscle opens its group, so the figure is still a one-step way in. Selection starts empty (it no longer mirrors `lastGroup`).
3. **Recovering Calves march** (8/4 dashes) instead of the fixed `3 3` dash. A selected muscle is drawn with a solid accent stroke.
4. **The Zone 2 bubble opens Cardio**, like the Cardio button.
5. **Token values the spec does not give:** `schh` (pressed) `#3B3250`, `ol` (outline) `#968AAB`, `olv` `#4A4159`, `pric` `#4A3A7A`, `onpric` `#EADDFF`, `empty` (bar track) `#3A3247`. `okc`/`onokc` stay green. Radii: `card` 28, `inner` 20, `pill` 28; new `figure` 40, `panel` 36, `small` 10, `chip` 12.
6. **Home scrolls only when it must.** A `ScrollView` with `flexGrow: 1` and the bottom actions at `marginTop: 'auto'`. On 390 × 844 nothing scrolls, and on a shorter phone nothing gets cut off.
7. **The glow uses SVG filters first.** The fallback (a 50%-opacity copy with stroke width 6 underneath) is used only if the device check misses 60 fps.

## Global Constraints

- Font: Outfit 400–800 via `@expo-google-fonts/outfit`. Every text style sets `fontFamily` through `font(weight)`, and no `fontWeight` is left in `src` (Android picks weight by family name).
- Tabular numerals on all counts: `fontVariant: ['tabular-nums']`.
- Home screen padding 10 dp, 8 dp gap between blocks.
- Reduce-motion turns off every animation (Reanimated `useReducedMotion`).
- Not built, rejected in review: opacity "breathing" on recovering muscles or rings, and ripple bubbles on ready dots.
- Copy uses the spec's strings verbatim (`Hot · 0–1d`, `↓ behind · 6 days ago`, `+2 over · today`, `Low priority`, `Zone 2 min`). Never an em dash.
- Run tests with `npx jest` and types with `npx tsc --noEmit` (`npm run` segfaults in Git Bash).

## Review Focus

1. **Fractional sets** (a secondary mover counts 0.5): counts, `+N over` and the header total show `34.5`, not `34.499999`. Tests in Task 2 use `setsText`.
2. **Target 0 during a deload or for a group with no target:** `pct` must be 0, not NaN or Infinity, and the ring and opacity must stay finite. Tested in Task 2.
3. **Tiny tap targets:** at 240 dp height the calves are about 9 dp wide. The 44 dp grow-rects from the old figure stay, under the visible hit paths. Tested in Task 4.
4. **Tonight with sets but no group** (only cardio or stretches logged): the pill shows `Tonight` with no group and does nothing when tapped. Tested in Task 2 and Task 7.
5. **Ties in the tile order** (many groups at 0%): the order must be stable (GROUPS order), or tiles jump around between renders. Tested in Task 2.

---

### Task 1: Soft tokens and Outfit font, app-wide

**Files:**
- Modify: `package.json` (via `npx expo install expo-font @expo-google-fonts/outfit`)
- Modify: `src/theme/tokens.ts`
- Create: `src/theme/font.ts`, `src/theme/font.test.ts`
- Modify: `src/app/_layout.tsx` (load fonts; render nothing until loaded)
- Modify: `jest.setup.js` (mock `@expo-google-fonts/outfit`'s `useFonts` to return `[true, null]`)
- Modify: every `src/**/*.tsx` text style (18 files use `fontWeight`; every style with `fontSize` gets `...font(w)`)
- Add: `docs/Workout App — Home screen build spec (Soft style).md` (commit the spec)

**Interfaces:**
- Produces: `tokens.color` keeps every current key with the Soft value below and adds `fig`, `justC`, `onJustC`, `recovC`, `onRecovC`, `restC`, `onRestC`, `neverC`, `onNeverC`, `track`, `never`, `silhouette`, `march`. `tokens.radius` = `{ card: 28, inner: 20, pill: 28, figure: 40, panel: 36, small: 10, chip: 12 }`.
- Produces: `font(weight: 400 | 500 | 600 | 700 | 800): { fontFamily: string }` in `src/theme/font.ts`, plus `FONT_FAMILIES` (the map passed to `useFonts`).

Token values (Dark): `bg #16121E`, `sc #221C2D` (spec card), `sch #30283F` (card2), `schh #3B3250`, `fig #0D0A12`, `on #F3ECFF`, `onv #CABFDE`, `ol #968AAB`, `olv #4A4159`, `pri #CBB8FF` (accent), `onpri #2A1A4D`, `pric #4A3A7A`, `onpric #EADDFF`, `errc #8C1D18`, `onerrc #FFDAD6`, `okc #1F3D2E`, `onokc #B8F0CF`, `just #FF5A1F`, `recov #FFC400`, `rest #3DA5FF`, `never #6A6475`, `silhouette #231D2C`, `march #FFE699`, `empty #3A3247`, `track rgba(255,255,255,.18)`, `justC #5C2D1C`/`onJustC #FFDBCC`, `recovC #4A3B00`/`onRecovC #FFE9A8`, `restC #14365A`/`onRestC #D3E6FF`, `neverC #2F2839`/`onNeverC #DCD3E8`. Update the header comment to name the Soft spec. `RECENCY_COLOR.never` in `src/ui/Panel.tsx` becomes `tokens.color.never`.

- [ ] **Step 1: Write the failing tests** in `src/theme/font.test.ts`

```ts
test('font maps each weight to its Outfit family', () => {
  expect(font(400)).toEqual({ fontFamily: 'Outfit_400Regular' });
  expect(font(800)).toEqual({ fontFamily: 'Outfit_800ExtraBold' });
});

test('no style in src sets fontWeight, and every fontSize line sets a family', () => {
  // Walk src/**/*.tsx except __tests__ with fs. For each line containing 'fontSize', expect /\.\.\.font\(|fontFamily/.
  // Expect no line in any file to contain 'fontWeight'.
});
```

Convention the scan relies on: in a style object, `fontSize` and `...font(w)` sit on the same line.

- [ ] **Step 2: Run** `npx jest src/theme` and expect FAIL (`font` is not defined).
- [ ] **Step 3: Install and implement.** Run `npx expo install expo-font @expo-google-fonts/outfit`. Write `font.ts` and the tokens. In `_layout.tsx`, call `useFonts(FONT_FAMILIES)` and return `null` until it is loaded. Add the jest mock. Replace every `fontWeight: 'N'` with `...font(N)` (`'500'` → 500, and so on), and add `...font(400)` to every text style that had no weight.
- [ ] **Step 4: Run** `npx jest` and `npx tsc --noEmit`. Expect all pass. Fix any existing test that asserted an old colour.
- [ ] **Step 5: Commit** with the message `feat(theme): Soft palette, radii and Outfit font across the app`.

### Task 2: Home derived values

**Files:**
- Create: `src/features/home/derive.ts`, `src/features/home/derive.test.ts`

**Interfaces:**
- Consumes: `GroupStatus`, `GROUPS`, `GroupId` from `src/builder`; `setsText` from `src/ui/labels`.
- Produces:
  - `pct(s: GroupStatus): number` (sets ÷ target, 0 when target is 0, can exceed 1)
  - `tileOrder(status: Record<GroupId, GroupStatus>): GroupId[]` (Calves last; the rest by `pct` ascending; stable on ties in GROUPS order)
  - `daysText(daysSince: number | null): string` (`today` / `yesterday` / `5 days ago` / `never`, all lowercase)
  - `tileNote(g: GroupId, s: GroupStatus): string`
  - `weekTotals(status): { sets: number; target: number; behind: number }`
  - `figureOpacity(s: GroupStatus): number`
  - `tonightLabel(groups: GroupId[], lastGroup: GroupId | null): { group: GroupId | null; extra: number }`

- [ ] **Step 1: Write the failing tests** (`st(sets, target, daysSince, behind=false)` builds a `GroupStatus`, with `recency` from `recencyOf`)

```ts
test('pct is 0 for a 0 target and can pass 1', () => { expect(pct(st(3, 0, 1))).toBe(0); expect(pct(st(14, 12, 0))).toBeCloseTo(1.1667); });
test('tileOrder: furthest behind first, ties in grid order, Calves last even at 0%', () => {
  // calves 0/6, chest 6/12, back 0/12, quads 0/8, the rest 12/12 -> ['back','quads','chest',...,'calves']
});
test('tileNote: behind, over, plain, and Calves never trained', () => {
  expect(tileNote('quads', st(3, 8, 6, true))).toBe('↓ behind · 6 days ago');
  expect(tileNote('chest', st(14, 12, 0))).toBe('+2 over · today');
  expect(tileNote('chest', st(12.5, 12, 1))).toBe('+0.5 over · yesterday');
  expect(tileNote('back', st(6, 12, 5))).toBe('5 days ago');
  expect(tileNote('back', st(6, 12, 1))).toBe('Yesterday');
  expect(tileNote('core', st(0, 6, null))).toBe('Never');
  expect(tileNote('calves', st(0, 6, null))).toBe('Low priority');
});
test('weekTotals sums sets and targets and counts behind', () => { /* 34.5 / 82, behind 2 */ });
test('figureOpacity: never 0.08, else 0.14 + 0.86 × min(pct, 1)', () => {
  expect(figureOpacity(st(0, 6, null))).toBe(0.08);
  expect(figureOpacity(st(6, 12, 2))).toBeCloseTo(0.57);
  expect(figureOpacity(st(20, 12, 0))).toBe(1);
  expect(figureOpacity(st(2, 0, 3))).toBeCloseTo(0.14);
});
test('tonightLabel prefers lastGroup, counts the others, and falls back to the last group trained', () => {
  expect(tonightLabel(['chest', 'arms'], 'arms')).toEqual({ group: 'arms', extra: 1 });
  expect(tonightLabel(['chest', 'arms'], 'quads')).toEqual({ group: 'arms', extra: 1 });
  expect(tonightLabel([], 'quads')).toEqual({ group: null, extra: 0 });
});
```

- [ ] **Step 2: Run** `npx jest src/features/home/derive` and expect FAIL.
- [ ] **Step 3: Implement** `derive.ts`. The note's priority is behind, then over (N = `setsText(sets - target)`), then plain time. Plain time capitalises the first letter of `daysText`. Calves with `daysSince === null` gives `Low priority`.
- [ ] **Step 4: Run** the tests again and expect PASS.
- [ ] **Step 5: Commit** with the message `feat(home): derived tile order, notes, totals and figure opacity`.

### Task 3: Motion gate and state icons

**Files:**
- Modify: `jest/reanimatedMock.js`: add `useAnimatedProps: fn => fn()`, `withRepeat: v => v`, `withSequence: (...a) => a[a.length - 1]`, `withDelay: (_, v) => v`, `cancelAnimation: () => {}`, `Easing: { linear: t => t, inOut: f => f, ease: t => t }`. Make `useReducedMotion` a `jest.fn(() => false)` so tests can flip it.
- Create: `src/ui/motion.ts`, `src/ui/StateIcon.tsx`, `src/__tests__/app/stateIcon.test.tsx`

**Interfaces:**
- Produces: `useMotion(): boolean` (true when animations should run, i.e. `!useReducedMotion()`).
- Produces: `StateIcon({ recency: Recency; color: string; testID?: string })`, a 12 dp box.
  - `just`: filled dot.
  - `recovering`: spinner. Ring with a 2.5 dp border, right border transparent, rotating 360° every 1.4 s linear through `withRepeat(withTiming(360, { duration: 1400, easing: Easing.linear }), -1)`. Static when `useMotion()` is false. The rotating view has testID `spin`.
  - `rested`: a 9 dp dot inside a 1.5 dp ring with a 2 dp gap.
  - `never`: a 12 dp dashed ring (`borderStyle: 'dashed'`) at 70% opacity.

- [ ] **Step 1: Write the failing tests:** each recency renders its shape (match by testIDs `icon-just` / `icon-recovering` / `icon-rested` / `icon-never`). `recovering` has a `spin` child with a rotate transform. With `useReducedMotion` mocked to `true`, `spin` is absent and the ring is static.
- [ ] **Step 2: Run** `npx jest stateIcon` and expect FAIL.
- [ ] **Step 3: Implement** `motion.ts` and `StateIcon.tsx`.
- [ ] **Step 4: Run** `npx jest` and expect all pass.
- [ ] **Step 5: Commit** with the message `feat(ui): motion gate and tile state icons`.

### Task 4: Anatomical figure (static)

**Files:**
- Delete: `src/features/body/regions.ts`. Create: `src/features/body/anatomy.ts`
- Modify: `src/features/body/regions.test.ts` → rename to `anatomy.test.ts`
- Rewrite: `src/features/body/BodyFigure.tsx`
- Modify: `src/__tests__/app/body.test.tsx`

**Interfaces:**
- Produces from `anatomy.ts`:
  - `VIEW_W = 200`, `VIEW_H = 420`, `SILHOUETTE: string`
  - `HEAD`, `HANDS`, `FEET` (ellipses `{ cx, cy, rx, ry }[]`), `NECK: Record<Side, string>`
  - `REGIONS: Region[]` with `Region = { side: Side; group: GroupId; path: string; bounds: Bounds }`
  - `pathBounds(d: string): Bounds` (min/max over every coordinate pair in an absolute M/C/L/Z path; control points make it a safe superset)
  - Path data is copied verbatim from the spec's "Figure path data". The back arms reuse the 4 front arm paths.
- Produces: `BodyFigure({ status, selected, onSelect })`. The `width` prop is gone. It renders one `Figure side` per call: `Figure({ side, status, selected, onSelect })`, exported and drawn at 166 × 240 with `viewBox="0 0 200 420"`. Home's FigureCard (Task 7) lays out the panels.

Drawing order inside the `Svg`:
1. `Defs` with one `Filter id="glow"`: `FeGaussianBlur stdDeviation 3.5` merged under `SourceGraphic`.
2. The silhouette (fill and stroke `silhouette`, `strokeWidth 8`, `strokeLinejoin="round"`) plus head, neck, hands and feet.
3. One `G filter="url(#glow)"` per group with its paths. Fill = state colour (`just`/`recov`/`rest`/`never`) at `figureOpacity`. Stroke = the same colour, 1.6 wide. Calves get `strokeDasharray "3 3"`. The selected group gets `pri` stroke at 3.5 wide with no dash.
4. The grow-rects (44 dp minimum, computed with the scale `240 / 420`).
5. The transparent hit paths, last. Keep testIDs `grow-${side}-${group}-${k}` and `hit-${side}-${group}-${k}`.

- [ ] **Step 1: Update the tests.** `anatomy.test.ts` keeps the existing side and membership tests, with bounds checked inside 200 × 420. Add:
  `expect(pathBounds('M10 20 C0 5 30 40 25 30 Z')).toEqual({ x: 0, y: 5, w: 30, h: 35 })`.
  `body.test.tsx` keeps the hit-above-grow ordering test and the front shoulder tap test. Add: calves on each side have at least one `grow-*` rect, and the selected group's paths have stroke `tokens.color.pri` with `strokeWidth 3.5`.
- [ ] **Step 2: Run** `npx jest body anatomy` and expect FAIL.
- [ ] **Step 3: Implement** `anatomy.ts` and the static `BodyFigure.tsx`.
- [ ] **Step 4: Run** `npx jest` and expect PASS. Home tests that press `hit-back-hamstrings-0` still pass until Task 7 changes the behaviour.
- [ ] **Step 5: Commit** with the message `feat(body): anatomical front and back figure with glow`.

### Task 5: Figure animations

**Files:**
- Modify: `src/features/body/BodyFigure.tsx` (extract `MuscleGroup` into `src/features/body/MuscleGroup.tsx` if the file passes ~200 lines)
- Modify: `src/__tests__/app/body.test.tsx`

**Interfaces:**
- Consumes: `useMotion()` (Task 3).
- One shared clock per `Figure`: `march` (`withRepeat(withTiming(-24, { duration: 1300, easing: Easing.linear }), -1)`) and `bounce`. `bounce` = `withRepeat(withSequence(withTiming(1, { duration: 1680 }), withTiming(1.08, { duration: 224 }), withTiming(0.98, { duration: 224 }), withTiming(1.03, { duration: 224 }), withTiming(1, { duration: 224 }), withTiming(1, { duration: 224 })), -1)`, which is still for 0–60%, bounces for 60–92% and is still for 92–100% of 2.8 s.
- A recovering, unselected group draws an extra stroke-only `AnimatedPath` per path: `stroke march`, width 3.6, `strokeDasharray "8 4"`, round caps, with animated `strokeDashoffset`. testID `march-${side}-${group}-${k}`.
- A rested, unselected group's `G` gets animated props `transform = matrix(s, 0, 0, s, cx(1 - s), cy(1 - s))`, where (cx, cy) is the centre of the union of its paths' bounds. testID `bounce-${side}-${group}`.
- Just trained, never trained and selected groups are static. When `useMotion()` is false, there are no `march-*` or `bounce-*` elements.

- [ ] **Step 1: Write the failing tests:**
  - A recovering Core has `march-front-core-*` paths, and a rested Back has `bounce-back-back`.
  - A just-trained Chest has neither.
  - Selecting the recovering Core removes its march.
  - With `useReducedMotion` returning true, `queryAllByTestId(/^(march|bounce)-/)` is empty.
- [ ] **Step 2: Run** `npx jest body` and expect FAIL.
- [ ] **Step 3: Implement** with `Animated.createAnimatedComponent(Path)` / `(G)` and `useAnimatedProps`.
- [ ] **Step 4: Run** `npx jest` and expect PASS.
- [ ] **Step 5: Commit** with the message `feat(body): marching outline for recovering, bounce for ready`.

### Task 6: Muscle tiles

**Files:**
- Create: `src/features/home/MuscleTiles.tsx`, `src/features/home/Ring.tsx`
- Delete (in Task 7, when Home stops using it): `src/features/home/GroupGrid.tsx`
- Test: `src/__tests__/app/tiles.test.tsx`

**Interfaces:**
- Consumes: `tileOrder`, `tileNote`, `pct` (Task 2), `StateIcon` (Task 3).
- Produces: `MuscleTiles({ status, selected, onOpen }: { status: Record<GroupId, GroupStatus>; selected: GroupId | null; onOpen(g: GroupId): void })`. It renders a 3 × 3 grid with an 8 dp gap, in `tileOrder`. Each tile is a `Pressable` with testID `group-card-${g}`, accessibility label `${name}, ${note}, ${sets} of ${target} sets`, minimum height 84 and padding 9 × 12.
  - Background is the state container (`justC` / `recovC` / `restC` / `neverC`), and all text and icons use its `on…` token.
  - Radii by index `i % 3`: 0 → TL28 TR28 BR28 BL10, 1 → 28 all round, 2 → TL10 TR28 BR28 BL28.
  - Row 1: name (15, 700) and `StateIcon`.
  - Row 2: `Ring` (30 dp, r 14, stroke 6, round cap, track `track`, arc in the text colour, from 12 o'clock, fraction `min(pct, 1)`), then the count (19, 800) and `/target` (13, 600, opacity 0.75).
  - Row 3: the note (12, opacity 0.85).
  - The selected tile gets `outlineWidth 3`, `outlineOffset 2`, `outlineColor pri`.
- Produces: `Ring({ size, radius, stroke, fraction, color, track })` (SVG circle with `strokeDasharray` / `strokeDashoffset`, rotated −90°).

- [ ] **Step 1: Write the failing tests:**
  - Tiles render in `tileOrder`: read testIDs in tree order.
  - The Quads tile shows `3`, `/8` and `↓ behind · 5 days ago` for 3 sets 5 days ago.
  - Calves never trained shows `Low priority` and sits last.
  - Pressing a tile calls `onOpen`.
  - The selected tile has `outlineWidth: 3`.
- [ ] **Step 2: Run** `npx jest tiles` and expect FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest` and expect PASS.
- [ ] **Step 5: Commit** with the message `feat(home): state-coloured muscle tiles with progress rings`.

### Task 7: Home assembly: bubbles, figure card, Tonight pill, actions

**Files:**
- Create: `src/features/home/StatBubbles.tsx`, `src/features/home/FigureCard.tsx`, `src/features/home/TonightPill.tsx` (moves `useMinutesSince` here), `src/features/home/ActionButtons.tsx`
- Delete: `WeekCard.tsx`, `GroupGrid.tsx`, `TonightStrip.tsx`, `ActivityCards.tsx` in `src/features/home/`
- Rewrite: `src/app/index.tsx`
- Rewrite: `src/__tests__/app/home.test.tsx`
- Create: `docs/verification/2026-12-03-soft-home-checklist.md` (with the Date / Content Type header)

**Interfaces:**
- `StatBubbles({ totals, deload, zone2Minutes, zone2Target, onHistory, onCardio })` lays out three cards in a row with flex 1.3 : 1 : 1 and an 8 dp gap.
  - Sets: `pri` background, `onpri` text. `34.5` (28, 800) then ` / 82` (15), and the caption `sets this week` or `deload week`. Radii 28/28/28/10. testID `bubble-sets`, presses `onHistory`.
  - Behind: `errc`/`onerrc`, the count (28, 800) and `behind`. Radius 28.
  - Zone 2: `sc`, `40/150`, caption `Zone 2 min`. testID `bubble-zone2`, presses `onCardio`.
- `FigureCard({ status, selected, onSelect })`: card `sc`, radius 40, height 300, padding 10.
  - Two panels, 172 × 248, radius 36, colour `fig`, each holding `Figure`.
  - A label pill (`Front`/`Back`, `on` background, `bg` text, 12 bold) is centred on each panel, its bottom 6 dp below the panel edge.
  - Under the panels, centred chips (`sch`, radius 12): `Hot · 0–1d` with a glowing `just` dot, `Warm · 2–4d` with `StateIcon recovering`, `Ready · 5d+` with `StateIcon rested`.
- `TonightPill({ group, extra, sets, firstSetAt, onPress })`: full width, 60 tall, radius 32, `on` background, `bg` text. testID `tonight-pill`.
  - Left: `Tonight · Arms +1` (12) over `9 sets · 4 min` (20). Use `1 set` in the singular.
  - Right: a 40 dp `pri` circle with a chevron.
  - Not pressable when `group` is null.
- `ActionButtons({ onCardio, onStretch })`: two buttons in a row, `sc` background, 52 tall, radius 28, icon + label (16). Reuse the heart and figure icons.
- `Home`: padding 10, gap 8, inside `ScrollView contentContainerStyle={{ flexGrow: 1 }}`. Order: bubbles, figure card, tiles, then the bottom block (`marginTop: 'auto'`) with the pill (when `tonight.sets > 0`) and the actions. Selection is local `useState<GroupId | null>(null)`. Figure `onSelect(g)`: if `g === selected` open the group, else select it. Tiles `onOpen` opens. The reopen-on-launch effect is unchanged.

- [ ] **Step 1: Rewrite `home.test.tsx`.** Keep the reopen and 45-minute tests. Replace the rest with:
  - The header shows `3 / 82`-style totals, `sets this week`, the behind count and `0/150` with `Zone 2 min`. Compute the expected totals from the fixture.
  - During a deload week the caption reads `deload week`. Use the fixture already used by History or block tests.
  - Pressing `bubble-sets` opens History; `bubble-zone2` and `Cardio` open Cardio; `Stretch` opens Stretch.
  - A first tap on `hit-back-hamstrings-0` does NOT navigate and gives the Hamstrings tile `outlineWidth: 3`. A second tap opens `screen-group-hamstrings`.
  - Pressing `group-card-quads` opens Quads.
  - Tonight pill: no pill before the first set. After 6 squat sets with `lastGroup: 'quads'` and first set 34 min ago, it shows `Tonight · Quads`, `6 sets · 34 min`, and pressing it opens Quads.
  - With sets but no group, the pill shows `Tonight` and pressing it stays on Home.
  - The 04:00 rollover removes the pill.
  - No `Last 7 days` or `BEHIND` text on Home.
- [ ] **Step 2: Run** `npx jest home` and expect FAIL.
- [ ] **Step 3: Implement** the four components and Home, and delete the four old files.
- [ ] **Step 4: Run** `npx jest` and `npx tsc --noEmit`. Expect all pass and no references to the deleted files.
- [ ] **Step 5: Write the on-device checklist.** It covers:
  - Fit on the phone with no scroll.
  - Glow at 60 fps; if it drops, switch to builder call 7's fallback.
  - The marching outline loops seamlessly.
  - The bounce stays in its own place (no drift).
  - The spinner spins.
  - Reduce motion (Android Settings → Accessibility → Remove animations) stops everything.
  - Outfit loads, with no system-font flash after the splash.
  - Tabular numerals: Outfit may not have a `tnum` feature, so check whether counts shift width.
  - Calves and arms are easy to tap.
  - Every other screen reads well in the new palette.
- [ ] **Step 6: Commit** with the message `feat(home): Soft layout with stat bubbles, figure card, tiles and Tonight pill`.

---

## Self-review notes

- Spec coverage:
  - Theme tokens: Task 1.
  - Derived values: Task 2.
  - Layout 1–4: Tasks 6–7.
  - Body figure and selection: Task 4.
  - Animations: Tasks 3 and 5.
  - Tiles: Task 6.
  - "Done when": Task 7 tests plus the device checklist.
  - Light theme: deferred by owner decision.
- Glow "dark only" is always on, because the app is dark only.
