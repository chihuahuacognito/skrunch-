import { G, Path } from 'react-native-svg';
import type { GroupId, GroupStatus, Recency } from '../../builder';
import { tokens } from '../../theme/tokens';
import { figureOpacity } from '../home/derive';
import type { Region, Side } from './anatomy';

const STATE_COLOR: Record<Recency, string> = {
  just: tokens.color.just, recovering: tokens.color.recov, rested: tokens.color.rest, never: tokens.color.never,
};

// Recovering outline (Soft spec, Animations, drawn still): 8 on, 4 off, 3.6 wide.
const MARCH_DASH = '8 4';
const MARCH_WIDTH = 3.6;

export type Indexed = Region & { k: number };

/**
 * One muscle group on one side: its regions filled by recency and volume, under the glow. Recovering groups get a
 * still dashed outline unless selected. Nothing animates (see Figure).
 */
export function MuscleGroup({ side, group, regions, status, selected, glow }: {
  side: Side; group: GroupId; regions: Indexed[]; status: GroupStatus; selected: boolean; glow: string;
}) {
  const color = STATE_COLOR[status.recency];
  const recovering = status.recency === 'recovering' && !selected;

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
    ? regions.map(r => <Path key={`o${r.k}`} testID={`outline-${side}-${group}-${r.k}`} d={r.path} {...MARCH_STYLE} />)
    : null;

  return <G filter={`url(#${glow})`}>{paths}{outlines}</G>;
}

const MARCH_STYLE = {
  fill: 'none', stroke: tokens.color.march, strokeWidth: MARCH_WIDTH, strokeDasharray: MARCH_DASH,
  strokeLinecap: 'round', strokeLinejoin: 'round',
} as const;
