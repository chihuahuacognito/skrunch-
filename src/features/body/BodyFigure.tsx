import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, FeGaussianBlur, FeMerge, FeMergeNode, Filter, Path, Rect } from 'react-native-svg';
import { useEffect } from 'react';
import { cancelAnimation, Easing, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import type { GroupId, GroupStatus } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { useMotion } from '../../ui/motion';
import { FEET, HANDS, HEAD, NECK, REGIONS, SILHOUETTE, VIEW_H, VIEW_W, type Side } from './anatomy';
import { MuscleGroup, type Indexed } from './MuscleGroup';

export const FIGURE_W = 166;
export const FIGURE_H = 240;
const MIN_HIT_DP = 44;
const SCALE = Math.min(FIGURE_W / VIEW_W, FIGURE_H / VIEW_H);

const MARCH_MS = 1300;
const BOUNCE_STILL_MS = 1680;
const BOUNCE_STEP_MS = 224;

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
 */
export function Figure({ side, status, selected, onSelect }: {
  side: Side; status: Record<GroupId, GroupStatus>; selected: GroupId | null; onSelect(g: GroupId): void;
}) {
  const regions = indexed(side);
  const groups = [...new Set(regions.map(r => r.group))];
  const hit = MIN_HIT_DP / SCALE;
  const glow = `glow-${side}`;
  const motion = useMotion();
  // One clock per side for every recovering outline, one for every bounce (Soft spec, Animations).
  const march = useSharedValue(0);
  const bounce = useSharedValue(1);
  useEffect(() => {
    if (!motion) return;
    march.value = withRepeat(withTiming(-24, { duration: MARCH_MS, easing: Easing.linear }), -1);
    // Still for 0-60% of 2.8 s, bounce 1 -> 1.08 -> 0.98 -> 1.03 -> 1 over 60-92%, still again to 100%.
    const step = (to: number) => withTiming(to, { duration: BOUNCE_STEP_MS });
    bounce.value = withRepeat(withSequence(withTiming(1, { duration: BOUNCE_STILL_MS }), step(1.08), step(0.98), step(1.03), step(1), step(1)), -1);
    return () => {
      cancelAnimation(march);
      cancelAnimation(bounce);
      march.value = 0;
      bounce.value = 1;
    };
  }, [motion, march, bounce]);
  return (
    <Svg width={FIGURE_W} height={FIGURE_H} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}>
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
          motion={motion}
          march={march}
          bounce={bounce}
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

/** Front and back side by side. Home switches to its own panels (FigureCard) in Task 7 of the Soft plan. */
export function BodyFigure({ status, selected, onSelect }: {
  status: Record<GroupId, GroupStatus>; selected: GroupId | null; onSelect(g: GroupId): void;
}) {
  return (
    <View style={styles.row}>
      {(['front', 'back'] as const).map(side => (
        <View key={side} style={styles.col}>
          <Figure side={side} status={status} selected={selected} onSelect={onSelect} />
          <Text style={styles.label}>{side === 'front' ? 'Front' : 'Back'}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-around' },
  col: { alignItems: 'center', gap: tokens.space.sm },
  label: { color: tokens.color.onv, ...font(400), fontSize: tokens.font.size.body },
});
