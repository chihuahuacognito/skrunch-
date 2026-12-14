import { G, Path } from 'react-native-svg';
import type { GroupId, GroupStatus, Recency } from '../../builder';
import { tokens } from '../../theme/tokens';
import type { Region, Side } from './anatomy';

// Darkroom figure: flat fills, one hue. Ready is solid brick, recovering deep oxblood, never trained barely there.
const FILL: Record<Recency, string> = {
  just: tokens.color.figJust, recovering: tokens.color.figRecov, rested: tokens.color.figRest, never: tokens.color.figNever,
};

export type Indexed = Region & { k: number };

/**
 * One muscle group on one side, filled by recency. Just-trained muscles get a thin pale outline so they read apart
 * from recovering ones; the selected group gets a wider outline in the text colour. Nothing animates (see Figure).
 */
export function MuscleGroup({ side, group, regions, status, selected }: {
  side: Side; group: GroupId; regions: Indexed[]; status: GroupStatus; selected: boolean;
}) {
  const just = status.recency === 'just';
  const stroke = selected ? tokens.color.on : just ? tokens.color.just : 'none';
  return (
    <G>
      {regions.map(r => (
        <Path
          key={r.k}
          testID={`muscle-${side}-${group}-${r.k}`}
          d={r.path}
          fill={FILL[status.recency]}
          stroke={stroke}
          strokeWidth={selected ? 3 : just ? 1.2 : 0}
          strokeLinejoin="round"
        />
      ))}
    </G>
  );
}
