import Svg, { Defs, Ellipse, FeGaussianBlur, FeMerge, FeMergeNode, Filter, Path, Rect } from 'react-native-svg';
import type { GroupId, GroupStatus } from '../../builder';
import { tokens } from '../../theme/tokens';
import { FEET, HANDS, HEAD, NECK, REGIONS, SILHOUETTE, VIEW_H, VIEW_W, type Side } from './anatomy';
import { MuscleGroup, type Indexed } from './MuscleGroup';

// The figure's drawn size on the spec's 390 dp screen. Tap margins are sized for it; on a narrower phone the figure
// scales down a little and the margins with it (about 40 dp at 360 dp wide).
const FIGURE_W = 166;
const FIGURE_H = 240;
const MIN_HIT_DP = 44;
const SCALE = Math.min(FIGURE_W / VIEW_W, FIGURE_H / VIEW_H);

/** Regions of one side, each numbered within its group (testIDs use the number). */
function indexed(side: Side): Indexed[] {
  const counter: Partial<Record<GroupId, number>> = {};
  return REGIONS.filter(r => r.side === side).map(r => {
    const k = counter[r.group] ?? 0;
    counter[r.group] = k + 1;
    return { ...r, k };
  });
}

/**
 * One side of the anatomical figure (Soft spec, Body figure). Fill colour = recency, fill opacity = volume, a glow
 * under every muscle, the selected group outlined in the accent. Each region is its own tap target; small ones get
 * a 44 x 44 dp margin underneath.
 *
 * Nothing here animates, on purpose: on Android react-native-svg redraws the whole figure in software on the UI
 * thread for every frame of any animation inside it, and each glowing group allocates a full-size bitmap and a new
 * blur per redraw. The Soft spec's marching outline and bounce stalled scrolling and swipes on Home (2026-12-03).
 * Drawn once, the figure is cached as a bitmap and costs nothing while still.
 */
export function Figure({ side, status, selected, onSelect }: {
  side: Side; status: Record<GroupId, GroupStatus>; selected: GroupId | null; onSelect(g: GroupId): void;
}) {
  const regions = indexed(side);
  const groups = [...new Set(regions.map(r => r.group))];
  const hit = MIN_HIT_DP / SCALE;
  const glow = `glow-${side}`;
  return (
    // Fills its panel (166 x 240 inside the spec's 172 x 248); the viewBox keeps the body's shape at any width.
    <Svg width="100%" height="100%" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
      <Defs>
        <Filter id={glow} x="-30%" y="-30%" width="160%" height="160%">
          <FeGaussianBlur in="SourceGraphic" stdDeviation={3.5} result="blur" />
          <FeMerge>
            <FeMergeNode in="blur" />
            <FeMergeNode in="SourceGraphic" />
          </FeMerge>
        </Filter>
      </Defs>
      <Path d={SILHOUETTE} fill={tokens.color.silhouette} stroke={tokens.color.silhouette} strokeWidth={8} strokeLinejoin="round" />
      <Path d={NECK[side]} fill={tokens.color.silhouette} />
      {[HEAD, ...HANDS, ...FEET].map((e, i) => <Ellipse key={i} {...e} fill={tokens.color.silhouette} />)}
      {groups.map(g => (
        <MuscleGroup
          key={g}
          side={side}
          group={g}
          regions={regions.filter(r => r.group === g)}
          status={status[g]}
          selected={selected === g}
          glow={glow}
        />
      ))}
      {/* Enlarged margins for small regions sit underneath, so they only catch taps beside a region. */}
      {regions.filter(r => r.bounds.w < hit || r.bounds.h < hit).map(r => {
        const w = Math.max(r.bounds.w, hit);
        const h = Math.max(r.bounds.h, hit);
        return (
          <Rect
            key={`grow-${r.group}-${r.k}`}
            testID={`grow-${side}-${r.group}-${r.k}`}
            x={r.bounds.x + r.bounds.w / 2 - w / 2}
            y={r.bounds.y + r.bounds.h / 2 - h / 2}
            width={w}
            height={h}
            fill="transparent"
            onPress={() => onSelect(r.group)}
          />
        );
      })}
      {/* Each visible region is its own target, on top: a tap on the shoulder cap always selects Shoulders. */}
      {regions.map(r => (
        <Path
          key={`hit-${r.group}-${r.k}`}
          testID={`hit-${side}-${r.group}-${r.k}`}
          d={r.path}
          fill="transparent"
          onPress={() => onSelect(r.group)}
        />
      ))}
    </Svg>
  );
}
