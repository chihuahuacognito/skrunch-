import type { History, LoggedSet } from '../../builder';
import type { LogMeta } from '../../store/log';

/**
 * Tonight's sets of one exercise replaced in memory, exactly as the store writes them (the day's 'free' session,
 * planned sets and targets updated, no sets = the exercise and an emptied session gone). The screen shows a set the
 * moment it is tapped; the write follows in the background. Untouched sessions and exercises keep their identity.
 */
export function withTonightSets(h: History, date: string, exerciseId: string, sets: LoggedSet[], meta: LogMeta): History {
  const at = h.sessions.findIndex(s => s.date === date && s.focus === 'free');
  if (sets.length === 0) {
    if (at < 0) return h;
    const day = h.sessions[at];
    const exercises = day.exercises.filter(x => x.exerciseId !== exerciseId);
    if (exercises.length === day.exercises.length) return h;
    const sessions = exercises.length === 0
      ? h.sessions.filter((_, i) => i !== at)
      : h.sessions.map((s, i) => (i === at ? { ...s, exercises } : s));
    return { ...h, sessions };
  }
  const logged = { targetMin: meta.targetMin, targetMax: meta.targetMax, plannedSets: meta.plannedSets, sets };
  if (at < 0) {
    const day = { date, focus: 'free' as const, intervals: meta.intervals, exercises: [{ exerciseId, chip: null, ...logged }] };
    // Sessions are ordered by date, then by when they were saved: a new one goes after every session up to its date.
    const after = h.sessions.findIndex(s => s.date > date);
    const sessions = after < 0 ? [...h.sessions, day] : [...h.sessions.slice(0, after), day, ...h.sessions.slice(after)];
    return { ...h, sessions };
  }
  const day = h.sessions[at];
  const x = day.exercises.findIndex(e => e.exerciseId === exerciseId);
  const exercises = x < 0
    ? [...day.exercises, { exerciseId, chip: null, ...logged }]
    : day.exercises.map((e, i) => (i === x ? { ...e, ...logged } : e));
  const next = { ...day, intervals: day.intervals || meta.intervals, exercises };
  return { ...h, sessions: h.sessions.map((s, i) => (i === at ? next : s)) };
}
