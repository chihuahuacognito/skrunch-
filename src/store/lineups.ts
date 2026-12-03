import type { CardPick, GroupId } from '../builder';
import { inTransaction, type SqlDb } from './sql';

/** Each muscle group's persistent exercise list. Only seeded groups have a key; an emptied group maps to []. */
export type Lineups = Partial<Record<GroupId, CardPick[]>>;

interface Row { group_id: string; position: number; exercise_id: string; role: string }

export async function loadLineups(db: SqlDb): Promise<Lineups> {
  const seeded = await db.getAllAsync<{ group_id: string }>('SELECT group_id FROM group_lineup_seeded');
  const rows = await db.getAllAsync<Row>('SELECT group_id, position, exercise_id, role FROM group_lineups ORDER BY position, exercise_id');
  const out: Record<string, CardPick[]> = {};
  for (const { group_id } of seeded) out[group_id] = [];
  for (const r of rows) (out[r.group_id] ??= []).push({ exerciseId: r.exercise_id, role: r.role } as CardPick);
  return out as Lineups;
}

/** Writes the first list for a group. Returns false, changing nothing, if the group was already seeded. */
export async function seedLineup(db: SqlDb, group: GroupId, cards: CardPick[]): Promise<boolean> {
  let seeded = false;
  await inTransaction(db, async tx => {
    const done = await tx.runAsync('INSERT OR IGNORE INTO group_lineup_seeded (group_id) VALUES (?)', group);
    if (done.changes === 0) return;
    for (let i = 0; i < cards.length; i++) {
      await tx.runAsync(
        'INSERT OR IGNORE INTO group_lineups (group_id, position, exercise_id, role) VALUES (?, ?, ?, ?)',
        group, i, cards[i].exerciseId, cards[i].role,
      );
    }
    seeded = true;
  });
  return seeded;
}

/** Appends after the last position. Does nothing if the exercise is already in the list. */
export async function addToLineup(db: SqlDb, group: GroupId, pick: CardPick): Promise<void> {
  await db.runAsync(
    `INSERT OR IGNORE INTO group_lineups (group_id, position, exercise_id, role)
     VALUES (?, COALESCE((SELECT MAX(position) + 1 FROM group_lineups WHERE group_id = ?), 0), ?, ?)`,
    group, group, pick.exerciseId, pick.role,
  );
}

export async function removeFromLineup(
  db: SqlDb, group: GroupId, exerciseId: string,
): Promise<{ pick: CardPick; position: number } | null> {
  const row = await db.getFirstAsync<Row>(
    'SELECT group_id, position, exercise_id, role FROM group_lineups WHERE group_id = ? AND exercise_id = ?', group, exerciseId,
  );
  if (!row) return null;
  await db.runAsync('DELETE FROM group_lineups WHERE group_id = ? AND exercise_id = ?', group, exerciseId);
  return { pick: { exerciseId: row.exercise_id, role: row.role } as CardPick, position: row.position };
}

/** Re-inserts at the given position. Positions are never compacted, so the old order comes back. */
export async function restoreToLineup(db: SqlDb, group: GroupId, pick: CardPick, position: number): Promise<void> {
  await db.runAsync(
    'INSERT OR IGNORE INTO group_lineups (group_id, position, exercise_id, role) VALUES (?, ?, ?, ?)',
    group, position, pick.exerciseId, pick.role,
  );
}

export async function removeEverywhere(db: SqlDb, exerciseId: string): Promise<void> {
  await db.runAsync('DELETE FROM group_lineups WHERE exercise_id = ?', exerciseId);
}
