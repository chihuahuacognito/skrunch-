import type { CardPick, SessionLog } from '../builder';
import { loadHistory, saveSession } from './history';
import {
  addToLineup, loadLineups, removeEverywhere, removeFromLineup, restoreToLineup, seedLineup,
} from './lineups';
import { MIGRATIONS, migrate } from './schema';
import type { SqlDb } from './sql';
import { nodeDb } from './test-utils/nodeDb';

let db: SqlDb;
beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
});

const pick = (id: string): CardPick => ({ exerciseId: id, role: 'main' } as CardPick);
const ids = async (group: 'quads' | 'chest') => ((await loadLineups(db))[group] ?? []).map(p => p.exerciseId);

test('seed writes the cards once; a second seed returns false and changes nothing', async () => {
  expect(await seedLineup(db, 'quads', [pick('a'), pick('b')])).toBe(true);
  expect(await seedLineup(db, 'quads', [pick('z')])).toBe(false);
  expect(await loadLineups(db)).toEqual({ quads: [pick('a'), pick('b')] });
});

test('add appends after the last position; adding an existing id is a no-op', async () => {
  await seedLineup(db, 'quads', [pick('a'), pick('b')]);
  await addToLineup(db, 'quads', pick('c'));
  await addToLineup(db, 'quads', pick('c'));
  expect(await ids('quads')).toEqual(['a', 'b', 'c']);
});

test('remove returns the pick and position; restore puts it back in the same place', async () => {
  await seedLineup(db, 'quads', [pick('a'), pick('b'), pick('c')]);
  const removed = await removeFromLineup(db, 'quads', 'b');
  expect(removed).toEqual({ pick: pick('b'), position: 1 });
  await addToLineup(db, 'quads', pick('d'));
  await restoreToLineup(db, 'quads', removed!.pick, removed!.position);
  expect(await ids('quads')).toEqual(['a', 'b', 'c', 'd']);
});

test('removing an id that is not in the list returns null', async () => {
  await seedLineup(db, 'quads', [pick('a')]);
  expect(await removeFromLineup(db, 'quads', 'nope')).toBeNull();
});

test('an emptied group stays seeded as []', async () => {
  await seedLineup(db, 'quads', [pick('a')]);
  await removeFromLineup(db, 'quads', 'a');
  expect(await loadLineups(db)).toEqual({ quads: [] });
  expect(await seedLineup(db, 'quads', [pick('a')])).toBe(false);
});

test('removeEverywhere drops the id from every group', async () => {
  await seedLineup(db, 'quads', [pick('a'), pick('b')]);
  await seedLineup(db, 'chest', [pick('b'), pick('c')]);
  await removeEverywhere(db, 'b');
  expect(await ids('quads')).toEqual(['a']);
  expect(await ids('chest')).toEqual(['c']);
});

test('migrate from v4 adds the tables and keeps existing data', async () => {
  const old = nodeDb();
  for (let v = 0; v < 4; v++) await old.execAsync(`BEGIN; ${MIGRATIONS[v]} PRAGMA user_version = ${v + 1}; COMMIT;`);
  const log: SessionLog = {
    date: '2026-12-01', focus: 'lower', intervals: true,
    exercises: [{ exerciseId: 'Plank', targetMin: null, targetMax: null, chip: null, plannedSets: null, sets: [{ weight: null, reps: null, seconds: 30 }] }],
  };
  await saveSession(old, log);
  await migrate(old);
  expect((await loadHistory(old)).sessions).toEqual([log]);
  expect(await loadLineups(old)).toEqual({});
});
