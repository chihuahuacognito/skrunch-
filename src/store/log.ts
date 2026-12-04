import type { LoggedSet } from '../builder';
import { inTransaction, type SqlDb } from './sql';

// Every done set is written the moment it happens, into the day's 'free' session row.

export interface LogMeta { plannedSets: number; targetMin: number | null; targetMax: number | null; intervals: boolean }

async function findDay(tx: SqlDb, date: string): Promise<number | null> {
  const row = await tx.getFirstAsync<{ id: number }>("SELECT id FROM sessions WHERE date = ? AND focus = 'free'", date);
  return row?.id ?? null;
}

async function daySession(tx: SqlDb, date: string, intervals: boolean): Promise<number> {
  const id = await findDay(tx, date);
  if (id !== null) {
    if (intervals) await tx.runAsync('UPDATE sessions SET intervals = 1 WHERE id = ?', id);
    return id;
  }
  const r = await tx.runAsync("INSERT INTO sessions (date, focus, intervals) VALUES (?, 'free', ?)", date, intervals ? 1 : 0);
  return r.lastInsertRowId;
}

async function exerciseRow(tx: SqlDb, sessionId: number, exerciseId: string, meta: LogMeta): Promise<number> {
  const row = await tx.getFirstAsync<{ id: number }>(
    'SELECT id FROM logged_exercises WHERE session_id = ? AND exercise_id = ?', sessionId, exerciseId,
  );
  if (row) {
    await tx.runAsync(
      'UPDATE logged_exercises SET planned_sets = ?, target_min = ?, target_max = ? WHERE id = ?',
      meta.plannedSets, meta.targetMin, meta.targetMax, row.id,
    );
    return row.id;
  }
  const pos = await tx.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM logged_exercises WHERE session_id = ?', sessionId);
  const r = await tx.runAsync(
    'INSERT INTO logged_exercises (session_id, position, exercise_id, target_min, target_max, chip, planned_sets) VALUES (?, ?, ?, ?, ?, NULL, ?)',
    sessionId, pos?.n ?? 0, exerciseId, meta.targetMin, meta.targetMax, meta.plannedSets,
  );
  return r.lastInsertRowId;
}

const insertSet = (tx: SqlDb, exId: number, position: number, s: LoggedSet, at: number) =>
  tx.runAsync(
    'INSERT INTO logged_sets (logged_exercise_id, position, weight, reps, seconds, logged_at) VALUES (?, ?, ?, ?, ?, ?)',
    exId, position, s.weight, s.reps, s.seconds, at,
  );

async function setCount(tx: SqlDb, date: string, exerciseId: string): Promise<number> {
  const row = await tx.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM logged_sets s JOIN logged_exercises x ON x.id = s.logged_exercise_id ' +
    "JOIN sessions d ON d.id = x.session_id WHERE d.date = ? AND d.focus = 'free' AND x.exercise_id = ?",
    date, exerciseId,
  );
  return row?.n ?? 0;
}

/** Logs set number `index` (0-based) of tonight's exercise. False, and nothing written, unless it is the next open set. */
export async function appendSet(
  db: SqlDb, date: string, exerciseId: string, set: LoggedSet, meta: LogMeta, index: number, at: number = Date.now(),
): Promise<boolean> {
  let written = false;
  await inTransaction(db, async tx => {
    if ((await setCount(tx, date, exerciseId)) !== index) return;
    const exId = await exerciseRow(tx, await daySession(tx, date, meta.intervals), exerciseId, meta);
    await insertSet(tx, exId, index, set, at);
    written = true;
  });
  return written;
}

async function remove(tx: SqlDb, date: string, exerciseId: string): Promise<void> {
  const sessionId = await findDay(tx, date);
  if (sessionId === null) return;
  const ex = await tx.getFirstAsync<{ id: number }>(
    'SELECT id FROM logged_exercises WHERE session_id = ? AND exercise_id = ?', sessionId, exerciseId,
  );
  if (ex) {
    await tx.runAsync('DELETE FROM logged_sets WHERE logged_exercise_id = ?', ex.id);
    await tx.runAsync('DELETE FROM logged_exercises WHERE id = ?', ex.id);
  }
  const left = await tx.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM logged_exercises WHERE session_id = ?', sessionId);
  if ((left?.n ?? 0) === 0) await tx.runAsync('DELETE FROM sessions WHERE id = ?', sessionId);
}

/** Replaces tonight's sets of one exercise (Edit). No sets removes the exercise. */
export async function replaceSets(
  db: SqlDb, date: string, exerciseId: string, sets: LoggedSet[], meta: LogMeta, at: number = Date.now(),
): Promise<void> {
  await inTransaction(db, async tx => {
    if (sets.length === 0) {
      await remove(tx, date, exerciseId);
      return;
    }
    const exId = await exerciseRow(tx, await daySession(tx, date, meta.intervals), exerciseId, meta);
    await tx.runAsync('DELETE FROM logged_sets WHERE logged_exercise_id = ?', exId);
    for (const [i, s] of sets.entries()) await insertSet(tx, exId, i, s, at);
  });
}

/** Undo: tonight's sets of one exercise go, and the day's session row goes with its last exercise. */
export async function removeExercise(db: SqlDb, date: string, exerciseId: string): Promise<void> {
  await inTransaction(db, tx => remove(tx, date, exerciseId));
}

export interface Span { first: number; last: number }

/** First and last set time (ms) on one day; null when nothing timed is logged there. */
export async function daySpan(db: SqlDb, date: string): Promise<Span | null> {
  const row = await db.getFirstAsync<{ first: number | null; last: number | null }>(
    'SELECT MIN(s.logged_at) AS first, MAX(s.logged_at) AS last FROM logged_sets s ' +
    'JOIN logged_exercises x ON x.id = s.logged_exercise_id JOIN sessions d ON d.id = x.session_id ' +
    'WHERE d.date = ? AND s.logged_at IS NOT NULL',
    date,
  );
  return row?.first == null || row.last == null ? null : { first: row.first, last: row.last };
}

/** First and last set time (ms) per training day, for History's minutes. Days logged before v4 have no times. */
export async function dayTimes(db: SqlDb): Promise<Record<string, { first: number; last: number }>> {
  const rows = await db.getAllAsync<{ date: string; first: number; last: number }>(
    'SELECT d.date AS date, MIN(s.logged_at) AS first, MAX(s.logged_at) AS last FROM logged_sets s ' +
    'JOIN logged_exercises x ON x.id = s.logged_exercise_id JOIN sessions d ON d.id = x.session_id ' +
    'WHERE s.logged_at IS NOT NULL GROUP BY d.date',
  );
  return Object.fromEntries(rows.map(r => [r.date, { first: r.first, last: r.last }]));
}

/** Every logged-exercise row of the exercise (or of every exercise, when null) on the date, in any session there. */
async function rowsOn(tx: SqlDb, date: string, exerciseId: string | null) {
  return tx.getAllAsync<{ id: number; session_id: number; exercise_id: string }>(
    'SELECT x.id, x.session_id, x.exercise_id FROM logged_exercises x JOIN sessions d ON d.id = x.session_id ' +
    'WHERE d.date = ? AND (? IS NULL OR x.exercise_id = ?) ORDER BY d.id, x.position',
    date, exerciseId, exerciseId,
  );
}

async function dropEmptySessions(tx: SqlDb, ids: Iterable<number>): Promise<void> {
  for (const id of new Set(ids)) {
    const left = await tx.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM logged_exercises WHERE session_id = ?', id);
    if ((left?.n ?? 0) === 0) await tx.runAsync('DELETE FROM sessions WHERE id = ?', id);
  }
}

/**
 * Moves what was logged on `from` to `to`: one exercise, or the whole day when `exerciseId` is null. It joins the
 * target day's session; an exercise already logged there gets the moved sets after its own. Sets keep their times.
 */
export async function moveLogged(db: SqlDb, from: string, to: string, exerciseId: string | null): Promise<void> {
  if (from === to) return;
  await inTransaction(db, async tx => {
    const rows = await rowsOn(tx, from, exerciseId);
    if (rows.length === 0) return;
    const intervals = await tx.getFirstAsync<{ n: number }>(
      'SELECT MAX(intervals) AS n FROM sessions WHERE id IN (' + rows.map(() => '?').join(',') + ')',
      ...rows.map(r => r.session_id),
    );
    const target = await daySession(tx, to, (intervals?.n ?? 0) === 1);
    for (const r of rows) {
      const there = await tx.getFirstAsync<{ id: number }>(
        'SELECT id FROM logged_exercises WHERE session_id = ? AND exercise_id = ? AND id <> ?', target, r.exercise_id, r.id,
      );
      if (there) {
        const n = await tx.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM logged_sets WHERE logged_exercise_id = ?', there.id);
        await tx.runAsync(
          'UPDATE logged_sets SET logged_exercise_id = ?, position = position + ? WHERE logged_exercise_id = ?',
          there.id, n?.n ?? 0, r.id,
        );
        await tx.runAsync('DELETE FROM logged_exercises WHERE id = ?', r.id);
      } else {
        const pos = await tx.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM logged_exercises WHERE session_id = ?', target);
        await tx.runAsync('UPDATE logged_exercises SET session_id = ?, position = ? WHERE id = ?', target, pos?.n ?? 0, r.id);
      }
    }
    await dropEmptySessions(tx, rows.map(r => r.session_id));
  });
}

/** Deletes everything logged for the exercise on the date, in any session there. */
export async function deleteLogged(db: SqlDb, date: string, exerciseId: string): Promise<void> {
  await inTransaction(db, async tx => {
    const rows = await rowsOn(tx, date, exerciseId);
    for (const r of rows) {
      await tx.runAsync('DELETE FROM logged_sets WHERE logged_exercise_id = ?', r.id);
      await tx.runAsync('DELETE FROM logged_exercises WHERE id = ?', r.id);
    }
    await dropEmptySessions(tx, rows.map(r => r.session_id));
  });
}
