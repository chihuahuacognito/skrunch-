import { loadHistory, saveSession, setFeedback } from '../store/history';
import { seedLineup } from '../store/lineups';
import { migrate } from '../store/schema';
import type { SqlDb } from '../store/sql';
import { nodeDb } from '../store/test-utils/nodeDb';
import { exportFileName, historyExport } from './export';

let db: SqlDb;
beforeEach(async () => {
  db = nodeDb();
  await migrate(db);
});

test('the export carries sessions with planned sets and feedback', async () => {
  await saveSession(db, {
    date: '2026-11-22', focus: 'lower', intervals: false,
    exercises: [{ exerciseId: 'Leg_Press', targetMin: 8, targetMax: 12, chip: 'right', plannedSets: 3, sets: [{ weight: 100, reps: 10, seconds: null }] }],
  });
  await setFeedback(db, 'Leg_Press', 'more');
  const out = JSON.parse(await historyExport(db, new Date(2026, 10, 23, 21, 5)));
  expect(out).toEqual({
    format: 'workout-history',
    schema: 5,
    exportedAt: '2026-11-23T21:05',
    feedback: { Leg_Press: 'more' },
    lineups: {},
    prefs: {},
    sessions: (await loadHistory(db)).sessions,
  });
  expect(out.sessions[0].exercises[0].plannedSets).toBe(3);
});

test('an empty database exports empty lists', async () => {
  const out = JSON.parse(await historyExport(db, new Date(2026, 0, 2, 7, 9)));
  expect(out).toMatchObject({ exportedAt: '2026-01-02T07:09', feedback: {}, sessions: [], lineups: {} });
});

test('the export carries seeded lists in order', async () => {
  await seedLineup(db, 'quads', [
    { exerciseId: 'Leg_Press', role: 'main' },
    { exerciseId: 'Leg_Extensions', role: 'accessory' },
  ]);
  const out = JSON.parse(await historyExport(db, new Date(2026, 10, 23)));
  expect(out.schema).toBe(5);
  expect(out.lineups).toEqual({
    quads: [
      { exerciseId: 'Leg_Press', role: 'main' },
      { exerciseId: 'Leg_Extensions', role: 'accessory' },
    ],
  });
});

test('the export is indented for reading', async () => {
  expect(await historyExport(db, new Date(2026, 10, 23))).toContain('\n  "format": "workout-history"');
});

test('the file name uses the training day', () => {
  expect(exportFileName('2026-11-23')).toBe('workout-history-2026-11-23.json');
});
