**Date**: 2026-12-03
**Content Type**: Design

# Muscle group screen: leaner layout and persistent lineups

## Why

The owner finds the selected muscle group screen (`src/app/group/[id].tsx`) bloated and awkward.
The panels and text are too large and uneven, and the add / remove / keep-exercises flows are confusing or missing.
On a phone, mid-set, every extra line and button costs attention.

Today:

- There are three ways to log a set: the numbered dots, the full-width "Completed" button, and Edit.
- Each exercise card stacks a role label, a 96px photo, a name, a target, a "last" line, the dots, a hint and a 56px button.
- The header card scrolls away. The bottom panel is fixed, but the rest timer and the Tonight chips make it tall.
- A dashed "About 8 sets is enough" card and a collapsible warm-up card each take a full-width slot.
- "More exercises" adds an exercise for tonight only. Nothing removes it, and nothing remembers it.
- The exercises rotate every session. `pickGroup` re-ranks from history, frozen only for the current night (`state.cards`).
- There are eight ad-hoc text sizes (11/12/13/14/15/18/24/30).

The clickable mock that this design follows is at https://claude.ai/artifact/3S2f4c4GpDQAfCwx8d9UJ5 (Design canvas, three artboards).

## Goals

- Each muscle group has **one persistent exercise list that the owner controls**.
  - It is seeded once, from what the group shows the first time it is opened after this ships.
  - Every add or remove immediately becomes the new default for every later session, until the owner changes it again.
  - There is no separate save step.
- The owner can **watch an exercise's demo before adding it**, by tapping its picture.
- **One way to log a set**: tap the next set button.
- A **compact, consistent screen**:
  - a fixed top that shrinks to one line while scrolling
  - a slim fixed bottom
  - smaller cards
  - a five-step type scale

## Non-goals

- No swap or "try this instead" suggestions. The owner explicitly does not want them.
- No drag-to-reorder for now. The order is kept: added exercises append to the end.
- No change to how targets, weights and progression are computed (`targetFor`).
- No change to Home, History, Stretch or Desk layouts.

## Anti-goals (a failure even if it works)

- Any animation inside a react-native-svg tree. This is the Home lag lesson: animate only native views.
- The list silently changing on its own between sessions.
- Losing a group's list on app update, on reinstall from backup, or on a new day.

## Approaches considered (storage of the lists)

- **A. A new `group_lineups` table, one row per exercise per group (chosen by the owner).**
  - The database enforces the shape.
  - Training data stays separate from app settings.
  - The order is stored.
- **B. A JSON array per group in the existing `settings` table.**
  - No migration is needed.
  - It mixes training data with app configuration, such as the backup folder, so a future settings reset could wipe the lists.
  - It needs parse guards.
- **C. Carry the list forward inside each night's `active_workout` state.** Rejected: the list would depend on the last night trained, and a reset day could lose it.

## Design

### Data

- **New migration (schema v5).**
  `CREATE TABLE group_lineups (group_id TEXT NOT NULL, position INTEGER NOT NULL, exercise_id TEXT NOT NULL, role TEXT NOT NULL, PRIMARY KEY (group_id, exercise_id));`
- **Store module.** A new `src/store/lineups.ts` provides:
  - `loadLineups(db)`, which returns `Partial<Record<GroupId, CardPick[]>>`
  - `seedLineup(db, group, cards)`, a no-op if the group already has rows
  - `addToLineup(db, group, id, role)`, which appends at max position + 1
  - `removeFromLineup(db, group, id)`
  - a restore helper used by Undo, which puts an exercise back at its old position
- **Seeding.**
  - On `openGroup`, a group with no rows is seeded from `pickGroup(...).cards`, which is today's exact behaviour.
  - A group whose list is empty because the owner removed everything stays empty. It is not re-seeded.
  - To tell "never seeded" from "emptied", a `group_seeded` marker is kept. It is either a row in a tiny `group_lineup_meta (group_id PRIMARY KEY)` table, or the same migration. This is a builder call.
- **Role.**
  - Seeded rows keep the role `pickGroup` gave them.
  - An added exercise gets `main` if `isMainLift(e, MAIN_PATTERNS[group])` and the group has no `main` yet. Otherwise it gets `accessory`.
  - `roleOf(id)` in `TonightProvider` keeps its current signature and reads the first lineup row that holds the exercise, the same "first found" rule it uses on `state.cards` today. This is a builder call.
  - When the exercise is in no lineup (it was removed after logging tonight), `roleOf` falls back to `isMainLift` against the patterns of the groups its primary muscles belong to.
  - Targets therefore stay global per exercise, as today. `targetFor` is unchanged, and the notification path, which only knows `exerciseId`, keeps working.
- **Tonight state.**
  - `cards` and `promoted` are removed from `TonightState`. The lists are now the persistent lineups.
  - `version` goes to 3. Today `loadTonight` discards any state whose version is not 2, so it must gain a real v2 to v3 upgrade that drops `cards` and `promoted`. Otherwise an app update mid-evening would lose tonight's rest and opened groups.
- **"Never" feedback.** Setting "Never" on an exercise in the demo sheet also removes it from every group list it is in. That is the owner's own action, not a suggestion.
- **Export.** `historyExport` gains `lineups` and moves to `schema: 4`, so a backup carries the lists.

### Screen layout (top to bottom)

1. **Fixed header, two states.**
   - **Full (list at top).** A back button, the group name (26), a recency dot plus "Rested · last worked 6 days ago" (14), and two stat tiles:
     - **This week**: x / target sets, a thin bar, and a "Behind" chip when the existing BEHIND rule fires.
     - **Tonight**: y / ~8 sets. It turns green and reads "Tonight · enough" at `ENOUGH_SETS`. This replaces `EnoughCard`.
   - **Mini (list scrolled past about 40px, back below about 8px).** One 56px row: back, name (20), "Week x/12 · Tonight y/8".
   - The swap is instant, with a layout change only. No animated SVG.
2. **Scrolling list.**
   - **Section line.** "Exercises" on the left; "Adds and removes are kept for next time" (12) on the right.
   - **Warm-up row.** A slim 48px collapsible row, shown until the first set. It replaces `WarmupCard`'s padding.
   - **Exercise card, open.**
     - A 56px picture with a small play badge. Tapping it opens the demo sheet.
     - The name (16/600).
     - A tappable target, "60 kg × 8 · 3 sets ✎" (20 / 14), which opens the existing `EditSheet`.
     - One "Last: ..." line (14).
     - A ⋮ menu with: Change weight or reps, Mark all sets done, Remove from Quads.
     - A row of set buttons, "Set 1 / Set 2 / Set 3", each 48px high with equal widths:
       - done: filled with a check
       - next: outlined in the accent colour and the only one tappable; tapping it logs the set and starts rest (today's `onDot`)
       - later: dim
   - **Exercise card, complete.** It collapses to one green row: a check, the name, "3 × 8 · 60 kg", and Undo (today's undo).
   - **"+ Add exercise".** A dashed 52px button that opens the Add sheet.
3. **Fixed bottom dock.**
   - **Toast (when present).** For example "Removed Leg extension from Quads", with Undo. It closes itself after 5 s.
   - **Rest (when running).** One row: "REST" plus "<name> · set n of m", the clock (26), +15 s and Skip (44px), and a thin bar.
   - **Tonight row.** A Home icon button, one chip per group opened tonight (the current one filled), and "N sets · M min". It is one line that scrolls sideways if needed, never wrapping.

### Add sheet

- A bottom sheet at about 75% height containing:
  - the title "Add to Quads" and the note "Stays in Quads until you remove it"
  - a Done button
  - a search field
  - the list
- **Candidates.** The same pool `pickGroup` ranks: strength, gym, primary muscle in the group, not "never". It excludes exercises already in the list, but exercises added while the sheet is open stay visible, marked as added.
- **Order.** `pickGroup`'s ranking order, with no "Suggested" labels, since the owner wants no suggestions.
- **Row: two tap areas.**
  - The **picture** (52px, play badge) opens the demo sheet.
  - The **rest of the row** toggles add / remove at once, with a + or ✓ icon.

### Demo sheet

- Reuse `DetailSheet`, which already has large photos, instructions, the last 5 logs, More / Less / Never and the post link. Add an optional primary action:
  - "Add to Quads" when opened from the Add sheet for an exercise not in the list
  - an "In tonight's list" state when the exercise is already in it
- The pictures on lineup cards open the same sheet.

### Removing

- Remove takes the exercise out of the group's persistent list, and its card off the screen, at once. The owner decided this.
- Sets already logged tonight stay logged. They happened, and they still count in "Tonight" and the week. They can no longer be edited from this screen once the toast is gone.
- The toast says so. For example: "Removed Leg extension · your 2 sets tonight are kept", with Undo. With no sets logged it reads "Removed Leg extension from Quads".
- Undo restores the row at its old position.
- If that exercise's rest is running, the rest keeps running. The builder may end it instead.

### Logging changes

- The "Completed" button is removed. "Mark all sets done" (⋮) calls today's `complete`.
- The rest notification's "Complete set" action is unchanged.

### Type and spacing

- The group screen and its components use one scale: **12 / 14 / 16 / 20 / 26**, with weights 400/500/600. Text still goes through `font(N)`.
- New tokens are added for this scale. The old `tokens.font.size` stays for the other screens until they are revisited.
- Card radius 18, card padding 12, list gap 10. Every tap target is at least 44px.

### Shared components

- `ExerciseCard` is also used by Cardio, with the `timer` slot, and its "Completed" button is how timed cardio gets logged. Cardio is out of scope, so it keeps today's `ExerciseCard` unchanged. The group screen gets a new compact card component. This is a builder call.
- Two card components is a known duplication. Raise it separately as a follow-up: Cardio's restyle, where a timed card needs its own one-tap log action.
- `GroupExtras` (`WarmupCard`, `EnoughCard`, `MoreList`) is replaced by the warm-up row, the tonight tile and the Add sheet.
- On the group screen, `SetDots` is replaced by the set-buttons row. `SetDots` stays while Cardio still uses it (it shows dots for interval items).

## Testing

- **Store.** Seeding happens once. Add appends, remove deletes, and restore returns to the old position. An emptied group is not re-seeded. The migration runs on a v4 database.
- **Provider.** `openGroup` seeds or loads. `roleOf` comes from the lineups. "Never" removes the exercise from the lists. Old tonight state still loads.
- **Screen.** These follow the existing jest patterns in `src/__tests__/app`:
  - logging via the next set button
  - remove plus Undo
  - add from the sheet
  - a picture tap opens the demo
  - the header switches to mini on scroll
  - the enough tile
- **Export.** The export includes the lineups.

## Left to the builder

- How "seeded" is recorded: a meta table, or a sentinel.
- The exact scroll thresholds for the mini header.
- Whether the toast lives in the dock or floats above it.
- Folding the old `tokens.font.size` users onto the new scale later. This is not part of this work.
