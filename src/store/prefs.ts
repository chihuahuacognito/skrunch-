import type { SqlDb } from './sql';

/** What the owner set for an exercise, kept as its default: planned sets and rest. null = the builder's default. */
export interface ExercisePref { sets: number | null; restSeconds: number | null }
export type Prefs = Record<string, ExercisePref>;

export async function loadPrefs(db: SqlDb): Promise<Prefs> {
  const rows = await db.getAllAsync<{ exercise_id: string; sets: number | null; rest_seconds: number | null }>(
    'SELECT exercise_id, sets, rest_seconds FROM exercise_prefs',
  );
  return Object.fromEntries(rows.map(r => [r.exercise_id, { sets: r.sets, restSeconds: r.rest_seconds }]));
}

export async function savePref(db: SqlDb, exerciseId: string, pref: ExercisePref): Promise<void> {
  await db.runAsync(
    'INSERT INTO exercise_prefs (exercise_id, sets, rest_seconds) VALUES (?, ?, ?) ' +
    'ON CONFLICT(exercise_id) DO UPDATE SET sets = excluded.sets, rest_seconds = excluded.rest_seconds',
    exerciseId, pref.sets, pref.restSeconds,
  );
}
