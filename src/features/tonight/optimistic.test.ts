import type { History } from '../../builder';
import { loadHistory } from '../../store/history';
import { replaceSets } from '../../store/log';
import { migrate } from '../../store/schema';
import { nodeDb } from '../../store/test-utils/nodeDb';
import { saveSession } from '../../store/history';
import { withTonightSets } from './optimistic';

const TODAY = '2026-12-04';
const meta = (planned: number) => ({ plannedSets: planned, targetMin: 8, targetMax: 12, intervals: false });
const s = (reps: number) => ({ weight: 50, reps, seconds: null });

// The in-memory change must match what loading the database gives after the same write.
test.each([
  ['first set of the night', [s(8)]],
  ['three sets', [s(8), s(8), s(6)]],
  ['emptied', []],
])('%s matches the stored result', async (_name, sets) => {
  const db = nodeDb();
  await migrate(db);
  await saveSession(db, { date: '2026-12-01', focus: 'free', intervals: false, exercises: [{ exerciseId: 'A', targetMin: 8, targetMax: 12, chip: null, plannedSets: 3, sets: [s(8)] }] });
  await replaceSets(db, TODAY, 'B', [s(10)], meta(3));
  const before: History = await loadHistory(db);
  await replaceSets(db, TODAY, 'A', sets, meta(4));
  expect(withTonightSets(before, TODAY, 'A', sets, meta(4))).toEqual(await loadHistory(db));
});

test('removing the last exercise of the night removes the day', async () => {
  const db = nodeDb();
  await migrate(db);
  await replaceSets(db, TODAY, 'A', [s(8)], meta(3));
  const before = await loadHistory(db);
  await replaceSets(db, TODAY, 'A', [], meta(3));
  expect(withTonightSets(before, TODAY, 'A', [], meta(3))).toEqual(await loadHistory(db));
});

test('untouched sessions keep their identity', () => {
  const old = { date: '2026-12-01', focus: 'free' as const, intervals: false, exercises: [] };
  const h: History = { sessions: [old], feedback: {} };
  expect(withTonightSets(h, TODAY, 'A', [s(8)], meta(3)).sessions[0]).toBe(old);
});
