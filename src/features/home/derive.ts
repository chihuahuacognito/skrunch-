import { GROUPS, type GroupId, type GroupStatus } from '../../builder';
import { setsText } from '../../ui/labels';

// Home's derived values (Soft spec, "New derived values"). BEHIND itself comes from the builder (plan, call 1).

/** Sets this week against target; 0 when there is no target; can exceed 1. */
export function pct(s: GroupStatus): number {
  return s.target > 0 ? s.sets / s.target : 0;
}

/** Tile order: Calves last, everything else furthest behind first; ties keep grid order. */
export function tileOrder(status: Record<GroupId, GroupStatus>): GroupId[] {
  const rest = GROUPS.filter(g => g !== 'calves');
  // Array.prototype.sort is stable, so equal pct keeps GROUPS order.
  return [...rest.sort((a, b) => pct(status[a]) - pct(status[b])), 'calves'];
}

/** 'today', 'yesterday', '5 days ago', 'never'. */
export function daysText(daysSince: number | null): string {
  if (daysSince === null) return 'never';
  if (daysSince === 0) return 'today';
  if (daysSince === 1) return 'yesterday';
  return `${daysSince} days ago`;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A tile's third row: behind, then over target, then the plain time. Untrained Calves are low priority. */
export function tileNote(g: GroupId, s: GroupStatus): string {
  if (s.behind) return `↓ behind · ${daysText(s.daysSince)}`;
  if (s.sets > s.target) return `+${setsText(s.sets - s.target)} over · ${daysText(s.daysSince)}`;
  if (g === 'calves' && s.daysSince === null) return 'Low priority';
  return capitalise(daysText(s.daysSince));
}

/** Header totals: all sets against all targets, and how many groups are behind. */
export function weekTotals(status: Record<GroupId, GroupStatus>): { sets: number; target: number; behind: number } {
  let sets = 0, target = 0, behind = 0;
  for (const g of GROUPS) {
    sets += status[g].sets;
    target += status[g].target;
    if (status[g].behind) behind += 1;
  }
  return { sets, target, behind };
}

/** Figure fill opacity: faint when never trained, otherwise brighter with volume. */
export function figureOpacity(s: GroupStatus): number {
  if (s.recency === 'never') return 0.08;
  return 0.14 + 0.86 * Math.min(pct(s), 1);
}

/** The Tonight pill's group: the last opened one if trained tonight, else the last trained; plus how many others. */
export function tonightLabel(groups: GroupId[], lastGroup: GroupId | null): { group: GroupId | null; extra: number } {
  if (groups.length === 0) return { group: null, extra: 0 };
  const group = lastGroup !== null && groups.includes(lastGroup) ? lastGroup : groups[groups.length - 1];
  return { group, extra: groups.length - 1 };
}
