import Animated, { useAnimatedProps, type SharedValue } from 'react-native-reanimated';
import { G, Path, type GProps } from 'react-native-svg';
import type { GroupId, GroupStatus, Recency } from '../../builder';
import { tokens } from '../../theme/tokens';
import { figureOpacity } from '../home/derive';
import type { Region, Side } from './anatomy';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedG = Animated.createAnimatedComponent(G);

const STATE_COLOR: Record<Recency, string> = {
  just: tokens.color.just, recovering: tokens.color.recov, rested: tokens.color.rest, never: tokens.color.never,
};

// Recovering outline (Soft spec, Animations): 8 on, 4 off, 3.6 wide; one dash period is 12, the clock runs 0 -> -24.
const MARCH_DASH = '8 4';
const MARCH_WIDTH = 3.6;

export type Indexed = Region & { k: number };

/**
 * One muscle group on one side: its regions filled by recency and volume, under the glow. Recovering groups get the
 * marching outline, rested groups bounce around their own centre; selected groups and reduce motion stay still.
 */
export function MuscleGroup({ side, group, regions, status, selected, motion, march, bounce, glow }: {
  side: Side; group: GroupId; regions: Indexed[]; status: GroupStatus; selected: boolean; motion: boolean;
  march: SharedValue<number>; bounce: SharedValue<number>; glow: string;
}) {
  const color = STATE_COLOR[status.recency];
  const recovering = status.recency === 'recovering' && !selected;
  const bouncing = status.recency === 'rested' && !selected && motion;
  const { cx, cy } = centre(regions);

  // Animated props skip react-native-svg's JS transform parsing and land on the native view, whose transform prop is
  // the 6-value `matrix` (GroupNativeComponent). GProps does not type it, hence the cast.
  const bounceProps = useAnimatedProps(() => {
    const s = bounce.value;
    return { matrix: [s, 0, 0, s, cx * (1 - s), cy * (1 - s)] };
  }) as unknown as Partial<GProps>;

  const paths = regions.map(r => (
    <Path
      key={r.k}
      testID={`muscle-${side}-${group}-${r.k}`}
      d={r.path}
      fill={color}
      fillOpacity={figureOpacity(status)}
      stroke={selected ? tokens.color.pri : recovering ? 'none' : color}
      strokeWidth={selected ? 3.5 : 1.6}
      strokeDasharray={group === 'calves' && !selected && !recovering ? '3 3' : undefined}
      strokeLinejoin="round"
    />
  ));
  const outlines = recovering
    ? regions.map(r => (motion
      ? <MarchingPath key={`m${r.k}`} testID={`march-${side}-${group}-${r.k}`} d={r.path} march={march} />
      : <Path key={`o${r.k}`} testID={`outline-${side}-${group}-${r.k}`} d={r.path} {...MARCH_STYLE} />))
    : null;

  if (bouncing) {
    return <AnimatedG testID={`bounce-${side}-${group}`} filter={`url(#${glow})`} animatedProps={bounceProps}>{paths}</AnimatedG>;
  }
  return <G filter={`url(#${glow})`}>{paths}{outlines}</G>;
}

const MARCH_STYLE = {
  fill: 'none', stroke: tokens.color.march, strokeWidth: MARCH_WIDTH, strokeDasharray: MARCH_DASH,
  strokeLinecap: 'round', strokeLinejoin: 'round',
} as const;

function MarchingPath({ d, march, testID }: { d: string; march: SharedValue<number>; testID: string }) {
  const props = useAnimatedProps(() => ({ strokeDashoffset: march.value }));
  return <AnimatedPath testID={testID} d={d} {...MARCH_STYLE} animatedProps={props} />;
}

/** The centre of the union of the group's region boxes: the bounce scales around it. */
function centre(regions: Indexed[]): { cx: number; cy: number } {
  const x0 = Math.min(...regions.map(r => r.bounds.x));
  const y0 = Math.min(...regions.map(r => r.bounds.y));
  const x1 = Math.max(...regions.map(r => r.bounds.x + r.bounds.w));
  const y1 = Math.max(...regions.map(r => r.bounds.y + r.bounds.h));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
}
