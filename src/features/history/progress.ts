import type { History } from '../../builder';

export type ProgressUnit = 'kg' | 'reps' | 'min';
export interface Progress { unit: ProgressUnit; points: { date: string; value: number }[] }

// Tunable: how many training days of one exercise the line shows.
const MAX_POINTS = 12;

/**
 * One value per day the exercise was done, oldest first: the top weight for loaded lifts, else the most reps in a
 * set, else the longest set in minutes. The unit follows the latest day, so a lift that went from bodyweight to
 * loaded reads in kg. null when it was never done.
 */
export function progressOf(history: History, exerciseId: string): Progress | null {
  const days = new Map<string, { kg: number; reps: number; min: number }>();
  for (const s of history.sessions) {
    for (const x of s.exercises) {
      if (x.exerciseId !== exerciseId || x.sets.length === 0) continue;
      const d = days.get(s.date) ?? { kg: 0, reps: 0, min: 0 };
      for (const set of x.sets) {
        d.kg = Math.max(d.kg, set.weight ?? 0);
        d.reps = Math.max(d.reps, set.reps ?? 0);
        d.min = Math.max(d.min, (set.seconds ?? 0) / 60);
      }
      days.set(s.date, d);
    }
  }
  if (days.size === 0) return null;
  const sorted = [...days.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-MAX_POINTS);
  const latest = sorted[sorted.length - 1][1];
  const unit: ProgressUnit = latest.kg > 0 ? 'kg' : latest.reps > 0 ? 'reps' : 'min';
  return { unit, points: sorted.map(([date, d]) => ({ date, value: unit === 'kg' ? d.kg : unit === 'reps' ? d.reps : Math.round(d.min) })) };
}
