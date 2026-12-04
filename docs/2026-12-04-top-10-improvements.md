**Date**: 2026-12-04
**Content Type**: Report

# Skrunch: top 10 improvements (keeping it minimal)

Two read-only audits of branch `feat/group-lineups` were merged here: one on performance and efficiency, one on UI/UX and features.
Claims 1 and 2 were re-checked by hand. Millisecond figures are estimates from reading the code, not measurements.

## Ranked list

### 1. Log the reps you actually did (correctness bug, M)
- Every Set tap saves the target, not what was done: `setOf(target)` in `src/features/tonight/TonightProvider.tsx:32`, used by `logDot` (:129) and Mark all (:143).
- So `isHit` (`src/builder/target.ts:40`) always passes and `targetFor` raises reps or weight every session (target.ts:76-82), even after a missed set.
- Edit writes one reps value onto every set (`src/app/group/[id].tsx:167`), so "8, 8, 6" can't be recorded.
- **Proposal:** the Set tap stays one tap and logs the target. Tapping a done set opens a tiny -1/+1 reps stepper for that set. A mis-tap on a later set logs the next set instead of doing nothing (`SetButtons.tsx:21-24`). Edit stops flattening sets.

### 2. Instant set logging (feel, M)
- After each set the app writes, then re-reads the whole history (4 full-table SELECTs, `src/store/history.ts:47-72`) before the button fills (`TonightProvider.tsx:128-138`).
- Each write opens a new native connection via `withExclusiveTransactionAsync` (`src/store/sql.ts:15`).
- Mark all runs one transaction per set plus two full loads (`TonightProvider.tsx:141-147`).
- No WAL pragma, and the tonight JSON is rewritten after every change.
- **Proposal:** update history in memory at once and write in the background on the main connection. Mark all becomes one transaction. Set `journal_mode=WAL`, `synchronous=NORMAL`.

### 3. Stop every tap re-rendering every screen (feel, M)
- The provider builds a new `api` object each render (`TonightProvider.tsx:249-252`) and nothing in `src` uses `React.memo`.
- Home (both figure SVGs and all tiles) stays mounted and re-renders under the group screen on every set, rest start, +15 s and rest end.
- **Proposal:** memoize `api`, split state from actions (or use a selector), memo `LineupCard`, `FigureCard` and `MuscleTiles`. Build one per-exercise history index per change, so targets and "last time" stop sorting all history per card (`prescribe.ts:22-27`, `block.ts:14`).

### 4. Easy / Right / Hard on the last set (progression, S)
- The design doc's chip is half-built: the `Chip` type exists (`src/builder/types.ts:5`), but the insert hard-codes NULL (`src/store/log.ts:36`) and `targetFor` ignores it.
- **Proposal:** after the last set, the rest row shows three small chips for a few seconds, defaulting to Right. Hard holds the weight; Easy twice allows a jump.

### 5. Say why the target changed (glanceability, S)
- The card shows "3 x 8 @ 60 kg" and the last log, so you work out the progression yourself.
- **Proposal:** one small tag next to the target: "+2.5 kg", "+1 rep" or "repeat".

### 6. PR moment (motivation, S)
- There is no record detection anywhere in `src`.
- **Proposal:** when a set beats your best for that exercise (estimated 1RM), its check turns gold with one haptic. No extra taps.

### 7. Smarter, cheaper rest timer (flow and battery, S)
- `useRemaining` re-renders 4 times a second even when the shown second is unchanged (`src/ui/useRemaining.ts:20-28`), and the bar re-lays out each time.
- +15 s is never remembered, and nothing points at the next set when rest ends.
- **Proposal:** update only when the second changes, animate the bar on the UI thread, and highlight the next Set button when rest ends. If you extend an exercise's rest twice, remember the longer rest.

### 8. History that shows progress, styled like the rest (UI, M)
- History is the last screen on the old type scale without the shared header (`src/app/history.tsx:91-99`), and is only reachable from the sets bubble.
- **Proposal:** restyle with `ScreenHeader`. Tapping an exercise shows one small line of top weight over time with PR markers. No new tab.

### 9. Faster cold start and lighter photos (feel, S)
- Nothing renders until 5 Outfit weights load at runtime (`src/app/_layout.tsx:23-25`), then Home is blank until the full history loads.
- `ExercisePhoto` always mounts a second animated frame plus per-card listeners, even with `animate={false}` (`ExercisePhoto.tsx:31-41,85-86`). The Add sheet lists every row in a plain ScrollView.
- **Proposal:** embed fonts with the expo-font config plugin and keep the splash up until ready. Add a static photo path and use a FlatList in the Add sheet.

### 10. Health Connect: sleep and resting heart rate (feature, M/L)
- This was deferred in the design doc. Today recovery comes only from training history (`src/builder/status.ts`).
- **Proposal:** a read-only pull of last night's sleep and resting HR that only nudges ready states, e.g. green to amber after a bad night. No new screen.

## Also worth doing (smaller)
- Warm-up row disappears after tonight's first set in any group (`group/[id].tsx:177`). Show it until the first set in this group.
- Weekly review: on the first open of a week, one dismissible line in Home's Tonight slot ("Last week: 4 sessions, 62 sets, 3 PRs, legs under target").
- Two type scales still coexist (`tokens.font.size` and `tokens.type`).

## Suggested order
1. Items 1 and 2 together: one change to the logging path that fixes progression and makes taps instant.
2. Item 3.
3. Items 4, 5 and 6: small, and they build on 1.
4. Items 7, 9 and 8.
5. Item 10 last: it adds a native permission and a new dependency.
