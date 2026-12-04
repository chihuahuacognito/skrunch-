import { emptyTonight } from '../tonight';
import { migrate } from './schema';
import type { SqlDb } from './sql';
import { nodeDb } from './test-utils/nodeDb';
import { loadTonight, saveTonight } from './tonight';

let db: SqlDb;
beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
});

test('a saved state reloads on the same day', async () => {
  const s = { ...emptyTonight('2026-11-25'), opened: ['quads' as const], lastGroup: 'quads' as const, lastActionAt: 5 };
  await saveTonight(db, s);
  expect(await loadTonight(db, '2026-11-25')).toEqual(s);
});

test('no row reads as an empty state for today', async () => {
  expect(await loadTonight(db, '2026-11-25')).toEqual(emptyTonight('2026-11-25'));
});

test('a state from yesterday is dropped and an empty one returned', async () => {
  await saveTonight(db, { ...emptyTonight('2026-11-24'), opened: ['quads'] });
  expect(await loadTonight(db, '2026-11-25')).toEqual(emptyTonight('2026-11-25'));
  expect(await db.getFirstAsync('SELECT * FROM active_workout')).toBeNull();
});

test('a version 1 Plan 4 draft is dropped, never parsed as tonight', async () => {
  await db.runAsync("INSERT INTO active_workout (id, date, state) VALUES (1, '2026-11-25', ?)", JSON.stringify({ version: 1, step: 0 }));
  expect(await loadTonight(db, '2026-11-25')).toEqual(emptyTonight('2026-11-25'));
  expect(await db.getFirstAsync('SELECT * FROM active_workout')).toBeNull();
});

test('an unreadable row is dropped', async () => {
  await db.runAsync("INSERT INTO active_workout (id, date, state) VALUES (1, '2026-11-25', 'not json')");
  expect(await loadTonight(db, '2026-11-25')).toEqual(emptyTonight('2026-11-25'));
});

const v2 = (date: string) => ({
  version: 2, date, rest: { endsAt: 9000, seconds: 120, exerciseId: 'Barbell_Squat', set: 1, of: 3 },
  lastRest: { exerciseId: 'Barbell_Squat', set: 1, of: 3 }, opened: ['quads'],
  cards: { quads: [{ exerciseId: 'Barbell_Squat', role: 'main' }] }, promoted: { quads: ['Hack_Squat'] },
  lastGroup: 'quads', lastActionAt: 5, firstSetAt: 4,
});

test('a v2 state from today loads as v3 with rest, opened and lastRest kept and cards/promoted/firstSetAt gone', async () => {
  const old = v2('2026-11-25');
  await db.runAsync("INSERT INTO active_workout (id, date, state) VALUES (1, '2026-11-25', ?)", JSON.stringify(old));
  const { cards, promoted, firstSetAt, ...kept } = old;
  expect(await loadTonight(db, '2026-11-25')).toEqual({ ...kept, version: 3, plans: {} });
});

test('a v2 state from another day is still discarded', async () => {
  await db.runAsync("INSERT INTO active_workout (id, date, state) VALUES (1, '2026-11-24', ?)", JSON.stringify(v2('2026-11-24')));
  expect(await loadTonight(db, '2026-11-25')).toEqual(emptyTonight('2026-11-25'));
  expect(await db.getFirstAsync('SELECT * FROM active_workout')).toBeNull();
});
