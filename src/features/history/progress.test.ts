import type { History, LoggedSet } from '../../builder';
import { progressOf } from './progress';

const set = (weight: number | null, reps: number | null, seconds: number | null = null): LoggedSet => ({ weight, reps, seconds });
const day = (date: string, id: string, sets: LoggedSet[]) =>
  ({ date, focus: 'free' as const, intervals: false, exercises: [{ exerciseId: id, targetMin: null, targetMax: null, chip: null, plannedSets: null, sets }] });

test('top weight per day, oldest first', () => {
  const h: History = { feedback: {}, sessions: [day('2026-12-02', 'A', [set(60, 6), set(65, 5)]), day('2026-11-28', 'A', [set(60, 6)]), day('2026-11-30', 'B', [set(10, 8)])] };
  expect(progressOf(h, 'A')).toEqual({ unit: 'kg', points: [{ date: '2026-11-28', value: 60 }, { date: '2026-12-02', value: 65 }] });
});

test('bodyweight reads in reps, timed in minutes, never done is null', () => {
  const h: History = { feedback: {}, sessions: [day('2026-12-01', 'P', [set(0, 12), set(0, 10)]), day('2026-12-01', 'Z', [set(null, null, 1500)])] };
  expect(progressOf(h, 'P')).toEqual({ unit: 'reps', points: [{ date: '2026-12-01', value: 12 }] });
  expect(progressOf(h, 'Z')).toEqual({ unit: 'min', points: [{ date: '2026-12-01', value: 25 }] });
  expect(progressOf(h, 'X')).toBeNull();
});
