# Home screen review: what's repeated, what's noise, what's missing

**Date**: 2026-12-05
**Content Type**: Report

Three reviewers looked at Home separately and read only the code:
- a mobile UI/UX designer
- a strength and fat-loss coach
- a walkthrough of four real moments: arriving at the gym, mid-session, a rest day, a desk stretch

Their findings mostly agree.

## Repeated

- **Recency (how long since a muscle was trained) is shown 4-6 times.** Figure colour, legend chips, tile colour, tile icon, tile note ("6 days ago"), and the group header one tap later.
- **Weekly volume is shown 3-4 times.** The total sets bubble, figure brightness, the tile ring and the tile number.
- **"Behind" is shown 3 times.** The bubble count, the tile note, and the group header chip.
- **Cardio has 2 entry points.** The Zone 2 bubble and the Cardio button.
- **Tonight's set count appears twice.** In the Tonight pill and in the dock.
- **The figure and the tiles answer the same question.** The figure is the biggest thing on screen and the slower one to use: a figure muscle takes 2 taps to open (`useSelection.ts:15`), a tile takes 1.

## Noise (doesn't change a decision)

- **Total sets, e.g. 34/82 (`StatBubbles.tsx:21`).**
  - It adds arms and shoulders together with chest and back. So it hides the imbalance the app exists to fix.
  - It's labelled "this week" but it's really the last 7 days (`status.ts:14`).
- **The "N behind" count.** You can't tap it, and it doesn't say which groups are behind.
- **The legend chips, figure brightness, the "Low priority" calves note and the version text.**
- **The Zone 2 target of 150 min (`status.ts:15`).**
  - This is the coach's view: 150 is the top of the research range.
  - On top of about 7 lifting hours a week, it means you always feel short.
  - The coach suggests about 90, or a simple "on pace" / "behind pace".

## Problems in how it works

- **Tiles sort by lowest % of target only (`derive.ts:12-16`).**
  - It ignores recovery: a muscle trained yesterday can still come out top-left.
  - It ignores the lagging-muscle priority, so arms at 40% outrank chest at 45%.
- **The tiles re-sort live mid-session.** The grid you learned moves as you log sets.
- **Home looks the same on a rest day, at 11am and at the gym.**

## Missing

From data the app already has:
- **A "train tonight" pick.** 1-2 groups that are recovered and behind, with lagging groups first and legs respecting 72 h. One tap starts one. All three reviewers named this the single biggest gap.
- **Times each group was trained this week ("Chest 1x").** The research aims for 2x a week per muscle (`volume.ts:54` already computes it).
- **Week in the training block ("Week 3 of 6, deload next week").** It's in `block.ts:13`.
- **Interval days for conditioning.** Computed in `status.ts:73-85`, never shown.
- **Progress signal: "last 7 days: 5 lifts up, 3 held, 1 down".** It's computable from the existing progression logic. History has it, but buried 3 taps deep.
- **A real History button.** Today the only way in is the total sets bubble, which doesn't look tappable.
- **A desk reset "done today" mark.** Nothing records it today (`desk.tsx:19`).

Needs new input:
- **Bodyweight 7-day average and weekly change.** One number each morning. The coach called this the biggest gap for fat loss, the main goal.
- **Steps and readiness from the Fitbit.** These need Health Connect sync, which was deferred.

## Consensus proposal

```
+--------------------------------------+
| TONIGHT                          (>) |
| Quads . Back                         |
| ready, furthest behind               |
|  (mid-session: Chest 6 . Back 4)     |
|  (rest day/daytime: Desk reset)      |
+--------------------------------------+
| Quads      | Hams       | Back       |
| 2/12  1x   | 0/10  0x   | 5/12  1x   |
| behind 6d  | behind 8d  | 3d         |
|   ... fixed 3x3 order ...            |
+--------------------------------------+
| Wk 3/6 . Z2 40/90 . Int 1/2          |
| [Stretch]  [Cardio]  [History]       |
+--------------------------------------+
```

- **Cut:** the figure card and legend, the three bubbles, and the version text (move it to History).
- **Add:** the Tonight card, which suggests before the first set, resumes during the session, and offers the desk reset on a rest day. Also add the "Nx" frequency, a one-line status strip, and a History button.
- **Keep:** the 9 tiles, now bigger, in a fixed order, with a single sets number.
- **Optional:** a bodyweight trend, which needs a new daily input, and a progress strip.
