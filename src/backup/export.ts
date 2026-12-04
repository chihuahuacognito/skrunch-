import { loadHistory } from '../store/history';
import { loadLineups } from '../store/lineups';
import { loadPrefs } from '../store/prefs';
import type { SqlDb } from '../store/sql';

const pad = (n: number) => String(n).padStart(2, '0');
const localStamp = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Everything worth keeping, as readable JSON: logged sessions (with planned sets), feedback, the per-group exercise lists and
 * each exercise's kept sets and rest. It is a backup
 * and can later feed a weekly review on the PC.
 */
export async function historyExport(db: SqlDb, now: Date): Promise<string> {
  const history = await loadHistory(db);
  const lineups = await loadLineups(db);
  const prefs = await loadPrefs(db);
  return JSON.stringify(
    {
      format: 'workout-history',
      schema: 5,
      exportedAt: localStamp(now),
      feedback: history.feedback,
      sessions: history.sessions,
      lineups,
      prefs,
    },
    null,
    2,
  );
}

export function exportFileName(today: string): string {
  return `workout-history-${today}.json`;
}
