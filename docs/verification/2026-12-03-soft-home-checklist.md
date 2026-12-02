# Soft-style Home: on-device checklist

**Date**: 2026-12-03
**Content Type**: Verification checklist

Branch `feat/soft-home`. Spec: `docs/Workout App — Home screen build spec (Soft style).md`. Plan: `docs/superpowers/plans/2026-12-03-soft-home-redesign.md`.
Jest cannot see any of these, so each one needs the phone.
A new APK build is needed (expo-font was added as a native module and a config plugin), so Expo Go may not be enough.

## Layout

- [ ] Home fits on the phone without scrolling: bubbles, figure card, 9 tiles, Tonight pill and Cardio / Stretch.
- [ ] No text sits on the bare background. Every element is on a card, bubble, tile or pill.
- [ ] The Front / Back pills straddle the bottom edge of each figure panel and are not clipped.
- [ ] The Hot / Warm / Ready chips fit in one row.
- [ ] Bubble numbers stay on one line ("150/150" in the Zone 2 bubble, "34.5 / 82" in Sets), shrinking rather than wrapping.
- [ ] Tile progress rings are round, not flat-sided.
- [ ] On a narrower phone or emulator (360 dp wide), both figure panels fit inside the card.

## Font

- [ ] Outfit shows on every screen (Home, group, Cardio, Stretch, History, desk reset, sheets), with no system-font flash after the splash.
- [ ] Bold weights look bold. Android picks the weight by family name, so a wrong mapping shows up as regular text.
- [ ] Counts don't change width as they update. Outfit may have no tabular-figures feature; if the numbers jiggle, raise it.

## Figure

- [ ] The glow shows under every muscle, and scrolling Home stays smooth (60 fps). If not, switch to plan call 7's fallback (a 50%-opacity copy, stroke 6, underneath).
- [ ] Recovering muscles (2–4 days): the dashed yellow outline marches around the edge with no jump when it loops.
- [ ] Ready muscles (5+ days): a short bounce every 2.8 s, staying in place (no drift to a corner). This animates rn-svg's native `matrix` prop. If nothing bounces, report it.
- [ ] Tiny muscles (calves, forearms) are easy to tap. The first tap outlines the muscle and its tile, and a second tap opens the group.
- [ ] The selected muscle stops animating.
- [ ] Open a group from the figure, then go Back: nothing is still selected, and every muscle animates again.
- [ ] During a workout on the group screen, the phone stays cool and smooth (Home's animations pause while it is covered).

## Motion

- [ ] The tile and legend spinners turn once every 1.4 s.
- [ ] Android Settings > Accessibility > Remove animations: every animation stops. Recovering muscles keep a still dashed outline.

## Behaviour

- [ ] Tapping the Sets bubble opens History. During week 6 of a block, it reads "deload week".
- [ ] The Zone 2 bubble and the Cardio button open Cardio. Stretch opens Stretch.
- [ ] After the first set, the Tonight pill reads "Tonight · <group>" (+N for more groups). Tapping it reopens that group.
- [ ] Every other screen reads well in the plum palette: rest panel, Completed buttons, sheets, history rows.
