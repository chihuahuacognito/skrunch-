import { GROUPS, recencyOf, type GroupId, type GroupStatus } from '../../builder';
import { pct, tileNote, tileOrder, tonightLabel, weekTotals } from './derive';

const st = (sets: number, target: number, daysSince: number | null, behind = false): GroupStatus =>
  ({ lastWorked: null, daysSince, recency: recencyOf(daysSince), sets, target, behind });

const all = (s: GroupStatus) => Object.fromEntries(GROUPS.map(g => [g, s])) as Record<GroupId, GroupStatus>;

test('pct is 0 for a 0 target and can pass 1', () => {
  expect(pct(st(3, 0, 1))).toBe(0);
  expect(pct(st(14, 12, 0))).toBeCloseTo(1.1667);
});

test('tileOrder: furthest behind first, ties in grid order, Calves last even at 0%', () => {
  const status = { ...all(st(12, 12, 2)), calves: st(0, 6, null), chest: st(6, 12, 2), back: st(0, 12, 6), quads: st(0, 8, 6) };
  const order = tileOrder(status);
  expect(order.slice(0, 3)).toEqual(['back', 'quads', 'chest']);
  expect(order.slice(3, 8)).toEqual(['shoulders', 'arms', 'core', 'glutes', 'hamstrings']);
  expect(order[8]).toBe('calves');
});

test('tileNote: short enough for a mono tile - behind, over, plain, never, and optional Calves', () => {
  expect(tileNote('quads', st(3, 8, 6, true))).toBe('Behind · 6d');
  expect(tileNote('quads', st(3, 8, 0, true))).toBe('Behind · Today');
  expect(tileNote('chest', st(14, 12, 0))).toBe('+2 over · Today');
  expect(tileNote('chest', st(12.5, 12, 1))).toBe('+0.5 over · 1d');
  expect(tileNote('back', st(6, 12, 5))).toBe('5d ago');
  expect(tileNote('back', st(6, 12, 0))).toBe('Today');
  expect(tileNote('core', st(0, 6, null, true))).toBe('Never');
  expect(tileNote('calves', st(0, 6, null, true))).toBe('Optional');
});

test('weekTotals sums sets and targets and counts behind', () => {
  const status = { ...all(st(4, 9, 2)), chest: st(2.5, 12, 3, true), back: st(0, 13, 8, true) };
  // 7 groups x 4 + 2.5 = 30.5 sets; 7 x 9 + 12 + 13 = 88 target.
  expect(weekTotals(status)).toEqual({ sets: 30.5, target: 88, behind: 2 });
});

test('tonightLabel prefers lastGroup, counts the others, and falls back to the last group trained', () => {
  expect(tonightLabel(['chest', 'arms'], 'arms')).toEqual({ group: 'arms', extra: 1 });
  expect(tonightLabel(['chest', 'arms'], 'chest')).toEqual({ group: 'chest', extra: 1 });
  expect(tonightLabel(['chest', 'arms'], 'quads')).toEqual({ group: 'arms', extra: 1 });
  expect(tonightLabel(['quads'], null)).toEqual({ group: 'quads', extra: 0 });
  expect(tonightLabel([], 'quads')).toEqual({ group: null, extra: 0 });
});
