**Date**: 2026-12-03
**Content Type**: Implementation Plan

# Muscle Group Screen: Leaner Layout and Persistent Lineups Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every muscle group a persistent, owner-controlled exercise list (add with demo preview, remove with Undo), and rebuild the group screen as a compact layout with a shrinking fixed header and a slim dock.

**Architecture:**
- A new SQLite table holds each group's list. It is seeded once from `pickGroup` and changed only by the owner's add and remove.
- `TonightProvider` loads the lists with history and exposes them. Tonight's state drops its per-night `cards` and `promoted`.
- The group screen is rebuilt from small components under `src/features/group/`. Cardio keeps today's `ExerciseCard`, `RestPanel` and `SetDots`.

**Tech Stack:** Expo / React Native, expo-router, expo-sqlite (node:sqlite in tests through `SqlDb`), Jest with @testing-library/react-native, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-03-group-screen-lineups-design.md` (read it with this plan). The clickable mock is https://claude.ai/artifact/3S2f4c4GpDQAfCwx8d9UJ5.

## Global Constraints

- Work on branch `feat/group-lineups` off `main`.
- Commit messages carry no AI co-author line. This is the owner's global rule.
- Never use the em dash, in code comments, copy or docs.
- Text styles spread `...font(N)` from `src/theme/font.ts`, never `fontWeight`. `src/theme/font.test.ts` enforces this.
- No animation inside any react-native-svg tree. Looping motion goes through `useMotion` in `src/ui/motion.ts` on native views only.
- Group-screen type scale: 12 / 14 / 16 / 20 / 26, weights 400/500/600.
- Card radius 18, card padding 12, list gap 10. Every tap target is at least 44px.
- Copy, verbatim from the spec and the mock:
  - "Exercises"
  - "Adds and removes are kept for next time"
  - "Add exercise"
  - "Add to <Group>"
  - "Stays in <Group> until you remove it"
  - "Done"
  - "Search exercises"
  - "Change weight or reps"
  - "Mark all sets done"
  - "Remove from <Group>"
  - "Removed <Name> from <Group>"
  - "Removed <Name> · your N sets tonight are kept" (use "set" when N is 1)
  - "Undo"
  - "This week"
  - "Tonight"
  - "Tonight · enough"
  - "Behind"
  - "In tonight's list"
  - "Set N"
- `ENOUGH_SETS` stays 8. The BEHIND rule stays `status.behind`. The toast lasts 5000 ms.
- `pnpm`/`npm` scripts: `npx jest <path>` for tests, `npm run typecheck` for types.

## Review Focus

1. **The app is updated mid-evening.** The stored tonight state is version 2. It must upgrade to v3 and keep `rest`, `opened` and `firstSetAt`, not be wiped. This is pinned in Task 3.
2. **A list holds an exercise id that is no longer in `LIBRARY`** (a library rebuild renamed it). The screen skips it, `roleOf` does not throw, and the row stays in the database. This is pinned in Tasks 4 and 10.
3. **Double-tapping an Add row, or adding while a remove is in flight.** There are never duplicate rows, and the screen shows the stored order. This is pinned in Tasks 1 and 4.
4. **Removing the exercise whose rest is running.** The rest keeps running and its notification still names it. Its sets stay logged. This is pinned in Task 10.
5. **A group the owner emptied.** It is not re-seeded on the next open. The screen shows the header, the Add button and nothing else. This is pinned in Tasks 1 and 10.

---

### Task 1: Lineup storage

**Files:**
- Modify: `src/store/schema.ts` (append migration 5)
- Create: `src/store/lineups.ts`
- Test: `src/store/lineups.test.ts`

**Interfaces:**
- Produces:
  - `type Lineups = Partial<Record<GroupId, CardPick[]>>`. Only seeded groups have a key. An emptied group maps to `[]`.
  - `loadLineups(db: SqlDb): Promise<Lineups>`. Rows are ordered by `position`, then `exercise_id`.
  - `seedLineup(db, group: GroupId, cards: CardPick[]): Promise<boolean>`. It writes the rows plus the seeded marker in one transaction and returns false if the group was already seeded.
  - `addToLineup(db, group, pick: CardPick): Promise<void>`. It appends at max position + 1, and is a no-op if the row exists.
  - `removeFromLineup(db, group, exerciseId): Promise<{ pick: CardPick; position: number } | null>`
  - `restoreToLineup(db, group, pick: CardPick, position: number): Promise<void>`. It re-inserts with that position. There is no compaction, so the order is restored.
  - `removeEverywhere(db, exerciseId): Promise<void>`
- Migration 5:
  `CREATE TABLE group_lineups (group_id TEXT NOT NULL, position INTEGER NOT NULL, exercise_id TEXT NOT NULL, role TEXT NOT NULL, PRIMARY KEY (group_id, exercise_id)); CREATE TABLE group_lineup_seeded (group_id TEXT PRIMARY KEY NOT NULL);`

- [ ] **Step 1: Write the failing tests** in `src/store/lineups.test.ts`. Use the `nodeDb()` and `migrate` setup from `history.test.ts`.
  - `seed writes the cards once; a second seed returns false and changes nothing`
  - `add appends after the last position; adding an existing id is a no-op` (adding twice gives one row)
  - `remove returns the pick and position; restore puts it back in the same place` (`[a,b,c]`, remove `b`, add `d`, restore `b`: the result is `[a,b,c,d]`)
  - `an emptied group stays seeded as []` (seed `[a]`, remove `a`: `loadLineups` gives `{ quads: [] }`, and `seedLineup` returns false)
  - `removeEverywhere drops the id from every group`
  - `migrate from v4 adds the tables and keeps existing data` (save a session, run migrate: the session is still there and `loadLineups` returns `{}`)
- [ ] **Step 2: Run** `npx jest src/store/lineups.test.ts`. Expected: FAIL, the module is not found.
- [ ] **Step 3: Implement** migration 5 and `src/store/lineups.ts`. Use `inTransaction` from `src/store/log.ts`, or the pattern it uses, for the seed. Use `INSERT OR IGNORE` for add.
- [ ] **Step 4: Run** `npx jest src/store`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(store): persistent per-group exercise lists`.

### Task 2: Role helpers in the builder

**Files:**
- Modify: `src/builder/pick.ts`, `src/builder/index.ts`
- Test: `src/builder/pick.test.ts` (it exists. Add to it.)

**Interfaces:**
- Produces (exported from `../builder`):
  - `roleWhenAdded(e: Exercise, group: GroupId, hasMain: boolean): Role`. This is `main` when `!hasMain && isMainLift(e, MAIN_PATTERNS[group])`, else `accessory`.
  - `naturalRole(e: Exercise): Role`. This is `main` if, for any group whose `GROUP_MUSCLES` overlaps `e.primary`, `isMainLift(e, MAIN_PATTERNS[group])`. Otherwise it is `accessory`.
  - `groupCandidates(input: GroupInput, group: GroupId): string[]`. This is `[...cards, ...more]` ids from `pickGroup`, in ranked order.

- [ ] **Step 1: Write the failing tests.**
  - `Barbell_Squat added to quads with no main is main; with a main it is accessory`
  - `Leg_Extensions is accessory in quads`
  - `naturalRole(Barbell_Squat) is main and naturalRole of a curl is accessory`
  - `groupCandidates(quads) starts with pickGroup cards then more`
- [ ] **Step 2: Run** `npx jest src/builder/pick.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement** the three functions in `pick.ts` and export them from `index.ts`.
- [ ] **Step 4: Run** `npx jest src/builder`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(builder): roles for added and orphaned exercises`.

### Task 3: Tonight state v3

**Files:**
- Modify: `src/tonight/types.ts`, `src/tonight/reduce.ts`, `src/store/tonight.ts`
- Test: `src/tonight/reduce.test.ts`, `src/store/tonight.test.ts`

**Interfaces:**
- Produces:
  - `TonightState` with `version: 3`, without `cards` and `promoted`.
  - The `open` action becomes `{ type: 'open'; group: GroupId; now: number }`.
  - The `promote` action is deleted.
  - `emptyTonight` returns v3.

- [ ] **Step 1: Update the tests.**
  - `reduce.test.ts`: `open records the group once and sets lastGroup` replaces the freezes-cards test. Delete `promote appends once`.
  - `store/tonight.test.ts`:
    - `a v2 state from today loads as v3 with rest, opened, lastRest and firstSetAt kept and cards/promoted gone`
    - `a v2 state from another day is still discarded`
- [ ] **Step 2: Run** `npx jest src/tonight src/store/tonight.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** In `parse`, accept version 2 or 3. For 2, return `{ ...rest, version: 3 }` without `cards` and `promoted`.
- [ ] **Step 4: Run** the same tests. Expected: PASS. `npm run typecheck` will now fail in the provider and the group screen. Tasks 4 and 10 fix that.
- [ ] **Step 5: Commit** `refactor(tonight): v3 state without per-night cards, upgrading v2`.

### Task 4: Provider owns the lists

**Files:**
- Modify: `src/features/tonight/TonightProvider.tsx`, `src/features/tonight/useTonight.ts`
- Test: `src/__tests__/app/tonight.test.tsx`

**Interfaces:**
- Consumes: Task 1's store functions, Task 2's `roleWhenAdded`, `naturalRole` and `groupCandidates`, and Task 3's v3 state.
- Produces (on `TonightApi`):
  - `lineupOf(group: GroupId): CardPick[] | null`. It is null until the group is seeded.
  - `openGroup(group: GroupId): void`. It dispatches `open`. If the group is not seeded, it seeds it from `pickGroup({ library, history: prior, today }, group).cards`, inside `run`, and updates `lineups`.
  - `addToLineup(group, exerciseId): Promise<void>`. The role comes from `roleWhenAdded`, with `hasMain` read from the current list.
  - `removeFromLineup(group, exerciseId): Promise<{ pick: CardPick; position: number } | null>`
  - `restoreToLineup(group, pick, position): Promise<void>`
  - `candidatesFor(group): string[]` (`groupCandidates(input, group)`)
  - `setFeedback(id, 'never')` also calls `removeEverywhere` and updates `lineups`.
  - `roleOf`: the first list in `GROUPS` order containing the id, else `naturalRole(BY_ID.get(id))`. An id not in `LIBRARY` returns `accessory` and never throws.
  - `promote` is removed.
- Every write goes through `run`, so the order is kept. `lineups` lives in React state, loaded beside history in the load effect.

- [ ] **Step 1: Update the tests** in `tonight.test.tsx`.
  - Replace `openGroup freezes cards...` with `openGroup seeds the list once; a later open after logging keeps it`.
  - Add:
    - `add appends with the right role; double add keeps one row`
    - `remove then restore returns the original order`
    - `an emptied group is not re-seeded on the next open or after a reload`
    - `Never removes the exercise from every list`
    - `roleOf of a removed exercise falls back to its natural role, so its target is unchanged`. Compare `targetOf` before and after removing `Barbell_Squat`.
    - `a list row whose id is not in the library does not throw`. Insert the row with `addToLineup` from the store directly.
  - In the existing tests, change `api.state.cards.quads?.[0]` to `api.lineupOf('quads')?.[0]`.
- [ ] **Step 2: Run** `npx jest src/__tests__/app/tonight.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** in the provider and the API type.
- [ ] **Step 4: Run** that file. Expected: PASS.
- [ ] **Step 5: Commit** `feat(tonight): provider loads, seeds and edits group lists`.

### Task 5: Export carries the lists

**Files:**
- Modify: `src/backup/export.ts`
- Test: `src/backup/export.test.ts`

**Interfaces:**
- Produces: the export JSON gains `lineups: Lineups` and `schema: 4`.

- [ ] **Step 1: Update the tests.**
  - The existing tests now expect `schema: 4` and `lineups: {}`.
  - Add `the export carries seeded lists in order`.
- [ ] **Step 2: Run** `npx jest src/backup`. Expected: FAIL.
- [ ] **Step 3: Implement** with `loadLineups(db)`.
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** `feat(backup): export group lists`.

### Task 6: Type scale and toast

**Files:**
- Modify: `src/theme/tokens.ts`
- Create: `src/ui/Toast.tsx`
- Test: `src/__tests__/app/toast.test.tsx`

**Interfaces:**
- Produces:
  - `tokens.type = { label: 12, sub: 14, body: 16, title: 20, display: 26 }`
  - `tokens.radius.tile = 18`
  - `Toast({ text, actionLabel?, onAction?, onHide, ms = 5000 }: {...})`. It renders `role="status"` text and an optional action button (testID `toast-action`), and calls `onHide` after `ms`.

- [ ] **Step 1: Write the test** `toast hides after 5 s; Undo calls onAction`, with fake timers.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - Light surface `tokens.color.on`, text `tokens.color.bg`, action text `tokens.color.pric`.
  - The `minHeight` is 48.
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): type scale tokens and toast`.

### Task 7: Lineup card and set buttons

**Files:**
- Create: `src/features/group/SetButtons.tsx`, `src/features/group/LineupCard.tsx`
- Test: `src/__tests__/app/lineupCard.test.tsx`

**Interfaces:**
- Produces:
  - `SetButtons({ exerciseId, count, done, onTap }: { exerciseId: string; count: number; done: number; onTap(i: number): void })`.
    - Each button has testID `set-<id>-<i>` and is 48px high with an equal flex width.
    - Done buttons are filled `pri` with a check.
    - The next button is outlined `pri` and is the only enabled one.
    - Later buttons are dim and disabled.
    - Labels read "Set N".
  - `LineupCard({ exerciseId, name, group, target, done, last, onSet, onEdit, onMarkAll, onRemove, onUndo, onWatch }: {...})`. The testID is `lineup-card-<id>`.
    - **Open.**
      - A 56px `ExercisePhoto` (`animate={false}`) inside a Pressable with testID `watch-<id>` and a small native play badge.
      - The name (16/600).
      - A target button (testID `target-<id>`): `targetText(target)` at 20 plus "N sets" at 14 plus a pencil. It calls `onEdit`.
      - The `last` line (14).
      - A ⋮ button (testID `menu-<id>`) opening an inline menu with "Change weight or reps", "Mark all sets done" and "Remove from <Group>" (testIDs `menu-edit-`, `menu-all-`, `menu-remove-`).
      - Then `SetButtons`.
    - **Complete** (done ≥ sets): one `okc` row with a check, the name, `doneText(done)` and an Undo button (testID `undo-<id>`).

- [ ] **Step 1: Write the failing tests.**
  - `only the next set button is enabled; tapping it calls onSet(1)`
  - `done sets show a check`
  - `the menu offers edit, mark all and remove and calls each`
  - `a complete card collapses to one row with Undo`
  - `the picture calls onWatch`
  - `no text style sets fontWeight`. This is covered by the font test. Run it.
- [ ] **Step 2: Run** `npx jest src/__tests__/app/lineupCard.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** with `tokens.type` and `tokens.radius.tile`. Use the colours from the mock (spec palette tokens only).
- [ ] **Step 4: Run** it, plus `npx jest src/theme`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(group): compact lineup card with set buttons and menu`.

### Task 8: Header (full and mini), one-line Tonight bar, rest row

**Files:**
- Create: `src/features/group/GroupHeader.tsx`, `src/features/group/RestRow.tsx`
- Modify: `src/features/exercise/TonightBar.tsx` (only the group screen uses it)
- Test: `src/__tests__/app/groupHeader.test.tsx`

**Interfaces:**
- Produces:
  - `GroupHeader({ group, status, tonight, enough, compact, onBack }: { group: GroupId; status: GroupStatus; tonight: number; enough: number; compact: boolean; onBack(): void })`.
    - **Full.**
      - A back button.
      - The name at 26.
      - A recency dot plus `workedText(status)` at 14. Move `workedText` here from `[id].tsx`.
      - Two tiles:
        - "This week": `sets / target` and a bar, plus "Behind" when `status.behind`.
        - "Tonight": `tonight / ~enough` and a bar. It turns `okc` with the label "Tonight · enough" at `tonight >= enough`.
    - **Mini.** One 56px row with back, the name at 20, and "Week x/target" · "Tonight y/enough".
    - The testIDs are `group-header-full` and `group-header-mini`.
  - `RestRow({ rest, name, onPlus, onSkip })`.
    - One row: "REST" plus "<name> · set n of m", the clock at 26, "+15 s" and "Skip" (44px), and a thin bar.
    - It keeps the screen awake (`useKeepAwake`) and has testID `rest-panel`, as the old panel did.
  - `TonightBar` keeps its props. It renders in a horizontal `ScrollView`: a Home icon button (testID `chip-home`), the group chips (the current one filled `pri`), and the count. It never wraps.

- [ ] **Step 1: Write the failing tests.**
  - `full header shows week and tonight tiles; Behind only when behind`
  - `tonight tile reads Tonight · enough at 8`
  - `compact renders the mini row only`
  - `rest row shows the clock and +15 s / Skip call back`
- [ ] **Step 2: Run** `npx jest src/__tests__/app/groupHeader.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use the `Bar` from `src/ui/Panel` for the bars.
- [ ] **Step 4: Run** it. Expected: PASS.
- [ ] **Step 5: Commit** `feat(group): full and mini header, rest row, one-line tonight bar`.

### Task 9: Add sheet and demo action

**Files:**
- Create: `src/features/group/AddSheet.tsx`
- Modify: `src/features/exercise/DetailSheet.tsx`
- Test: `src/__tests__/app/addSheet.test.tsx`

**Interfaces:**
- Produces:
  - `AddSheet({ visible, group, rows, onToggle, onWatch, onClose }: { visible: boolean; group: GroupId; rows: { id: string; name: string; sub: string; added: boolean }[]; onToggle(id: string): void; onWatch(id: string): void; onClose(): void })`.
    - It is a modal bottom sheet at about 75% height.
    - The title is "Add to <Group>", with the note "Stays in <Group> until you remove it" and a "Done" button.
    - A search `TextInput` ("Search exercises") filters by name, case-insensitive.
    - Each row has two Pressables:
      - the picture (testID `add-watch-<id>`, 52px, play badge), which calls `onWatch`
      - the rest of the row (testID `add-toggle-<id>`, `accessibilityState.selected = added`, + or ✓ icon), which calls `onToggle`
  - `DetailSheet` gains an optional `action?: { kind: 'add'; label: string; onPress(): void } | { kind: 'in' }`.
    - It renders a primary button (testID `detail-add`) or the "In tonight's list" state at the top of the body, under the photo.
    - Cardio passes nothing and is unchanged.

- [ ] **Step 1: Write the failing tests.**
  - `search filters rows`
  - `row tap toggles, picture tap watches`
  - `Done closes`
  - `DetailSheet shows Add to Quads and calls it; kind in shows In tonight's list`
- [ ] **Step 2: Run** them. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest src/__tests__/app/addSheet.test.tsx src/__tests__/app/cardio.test.tsx`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(group): add sheet with demo preview action`.

### Task 10: Rebuild the group screen

**Files:**
- Modify: `src/app/group/[id].tsx`
- Delete: `src/features/exercise/GroupExtras.tsx`
- Test: `src/__tests__/app/group.test.tsx` (rewrite)

**Interfaces:**
- Consumes everything above.
- **Screen state:** `editing`, `detail`, `addOpen`, `addedNow: string[]` (ids added while the sheet is open, kept visible as added), `compact`, `toast: { text; undo?: () => void } | null` and `menuFor`.
- **Layout:**
  - a fixed `GroupHeader`, then a `ScrollView` whose `onScroll` sets `compact` true above 40 and false below 8 (`scrollEventThrottle={16}`)
  - the section line, then a slim warm-up row (shown while `summary.sets === 0`; 48px, collapsible; the old `WarmupCard` content)
  - the `LineupCard`s for `lineupOf(group)`, skipping ids not in `BY_ID`, then the dashed "Add exercise" button (testID `add-exercise`)
  - the dock: `Toast`, `RestRow`, `TonightBar`
- **Wiring:**
  - Set taps reuse today's `onDot`. "Mark all sets done" reuses today's `onComplete`.
  - Removing:
    - calls `removeFromLineup`
    - shows the toast with the spec copy (it counts `doneSets(id).length`)
    - Undo calls `restoreToLineup`
  - Add rows come from `candidatesFor(group)`, excluding listed ids except `addedNow`. The sub line is `${targetText(targetOf(id))} · ${last(id)}`.
  - Watching opens `DetailSheet` with `action` `add` (calls `addToLineup`, then closes) or `in`.
  - Tonight's set count (`directTonight`) stays as computed today.

- [ ] **Step 1: Rewrite `group.test.tsx`.** Keep the helpers. Move the existing behaviours to the new testIDs:
  - set logging and rest at 2:00 (with a double tap logging once)
  - a later set ignored
  - the third set completes and rests
  - "Mark all sets done" plus Undo
  - first-time weight
  - Edit 2 × 7
  - warm-up until the first set
  - enough at 8
  - the Home chip
  - an unknown id redirects
  - a picture opens the detail sheet
  - 0 kg blocked
  - the 0 kg weight field
  - Edit before any set

  Add:
  - `opens with the seeded list; the list survives a remount and a new day`
  - `Add exercise: toggle a row adds a card at the end and keeps it after remount`
  - `the Add sheet picture opens the demo; Add to Quads adds and closes`
  - `remove hides the card, the toast says the sets are kept, Undo restores the position`
  - `removing the exercise with a running rest keeps the rest panel`
  - `an emptied group shows only the header and Add exercise after remount`
  - `scrolling past 40 shows the mini header; back to top restores it` (fire `scroll` with `contentOffset.y`)
  - `a list id missing from the library is skipped`
- [ ] **Step 2: Run** `npx jest src/__tests__/app/group.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement** the screen and delete `GroupExtras.tsx`.
- [ ] **Step 4: Run** `npx jest` (all) and `npm run typecheck`. Expected: all pass, no type errors.
- [ ] **Step 5: Commit** `feat(group): lean screen with persistent lists`.

### Task 11: Device checklist

**Files:**
- Create: `docs/verification/2026-12-03-group-lineups-checklist.md` (with the Date and Content Type header)

- [ ] **Step 1: Write the checklist.** It covers:
  - a smooth scroll and the header swap with no jump
  - the toast placement above the dock
  - the add, watch, remove and undo flows
  - the list surviving an app kill and the next day
  - the rest notification after removing its exercise
  - an upgrade over the current APK mid-evening keeping the rest
  - 44px targets one-handed
- [ ] **Step 2: Commit** `docs: device checklist for group lists`.
