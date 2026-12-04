// The subset of expo-sqlite's SQLiteDatabase the app uses. Tests back it with node:sqlite.
export type SqlParam = string | number | null;

export interface SqlDb {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, ...params: SqlParam[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, ...params: SqlParam[]): Promise<T[]>;
  getFirstAsync<T>(sql: string, ...params: SqlParam[]): Promise<T | null>;
}

/**
 * Runs the task atomically on the main connection: everything it writes lands, or nothing does. Every write goes
 * through TonightProvider's one-at-a-time queue, so no other write can slip in (expo-sqlite's exclusive variant
 * opened a new native connection per call, which made each logged set slow).
 */
export async function inTransaction(db: SqlDb, task: (tx: SqlDb) => Promise<void>): Promise<void> {
  await db.execAsync('BEGIN');
  try {
    await task(db);
    await db.execAsync('COMMIT');
  } catch (e) {
    await db.execAsync('ROLLBACK');
    throw e;
  }
}
