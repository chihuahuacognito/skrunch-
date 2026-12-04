import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  GROUPS, groupCandidates, naturalRole, pickGroup, roleWhenAdded, targetFor,
  type CardPick, type Feedback, type GroupId, type GroupInput, type History, type LoggedSet, type Role, type Target,
} from '../../builder';
import { loadPrefs, savePref, type ExercisePref, type Prefs } from '../../store/prefs';
import { isInterval } from '../../builder/parts';
import { impact, tick } from '../../haptics';
import { clearRest, onRestAction, showRest } from '../../notify/rest';
import { useDb } from '../../store/DbContext';
import { loadHistory, setFeedback as saveFeedback } from '../../store/history';
import {
  addToLineup as storeAdd, loadLineups, removeEverywhere, removeFromLineup as storeRemove, restoreToLineup as storeRestore,
  seedLineup, type Lineups,
} from '../../store/lineups';
import { appendSet, daySpan, deleteLogged, moveLogged, type Span, removeExercise, replaceSets, type LogMeta } from '../../store/log';
import { loadTonight, saveTonight } from '../../store/tonight';
import { emptyTonight, reduceTonight, restNotice, type Plan, type TonightAction, type TonightState } from '../../tonight';
import { LIBRARY } from '../../ui/library';
import { useToday } from '../../ui/useToday';
import { withTonightSets } from './optimistic';
import { TonightContext, type TonightApi } from './useTonight';

const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));
const NAMES = new Map(LIBRARY.map(e => [e.id, e.name]));
const pad = (n: number) => String(n).padStart(2, '0');
const timeOfDay = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const meta = (t: Target, intervals: boolean): LogMeta =>
  ({ plannedSets: t.sets, targetMin: t.reps, targetMax: t.range?.[1] ?? null, intervals });
const setOf = (t: Target): LoggedSet => ({ weight: t.weight, reps: t.reps, seconds: t.minutes === null ? null : t.minutes * 60 });
const NO_SETS: LoggedSet[] = [];
const NO_PREF: ExercisePref = { sets: null, restSeconds: null };
// Tunable: added rest (+15 s taps in one rest) that becomes the exercise's kept rest.
const KEEP_REST_AFTER = 30;

/** Tonight's sets of one exercise: the day's 'free' row only, as appendSet counts. The stored array, not a copy. */
function tonightSets(h: History, today: string, id: string): LoggedSet[] {
  const day = h.sessions.find(s => s.date === today && s.focus === 'free');
  return day?.exercises.find(x => x.exerciseId === id)?.sets ?? NO_SETS;
}

/**
 * Owns tonight: history, the tonight UI state, writes in the order they were asked for, the rest timer and its
 * notification. Every screen reads it through useTonight().
 */
export function TonightProvider({ children }: { children: ReactNode }) {
  const db = useDb();
  const today = useToday();
  const [history, setHistory] = useState<History>({ sessions: [], feedback: {} });
  // Read by taps that come faster than renders, so every tap sees the sets the ones before it logged.
  const historyRef = useRef(history);
  const commitHistory = useCallback((next: History) => {
    historyRef.current = next;
    setHistory(next);
  }, []);
  const [prefs, setPrefs] = useState<Prefs>({});
  const prefsRef = useRef(prefs);
  const [state, setState] = useState<TonightState>(() => emptyTonight(today));
  const [lineups, setLineups] = useState<Lineups>({});
  const [ready, setReady] = useState(false);
  const [span, setSpan] = useState<Span | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const p = chain.current.then(task);
    chain.current = p.catch(e => console.warn('a tonight write failed', e));
    return p;
  }, []);
  const dispatch = useCallback((a: TonightAction) => setState(s => reduceTonight(s, a)), []);
  // Read inside `run` tasks, so a queued write sees what the writes before it left.
  const lineupsRef = useRef(lineups);
  const commitLineups = useCallback((next: Lineups) => {
    lineupsRef.current = next;
    setLineups(next);
  }, []);

  // Load (and reload on a new training day).
  useEffect(() => {
    let live = true;
    setReady(false);
    void run(async () => {
      const [h, s, l, p, t] = await Promise.all([loadHistory(db), loadTonight(db, today), loadLineups(db), loadPrefs(db), daySpan(db, today)]);
      if (!live) return;
      commitHistory(h);
      setSpan(t);
      prefsRef.current = p;
      setPrefs(p);
      setState(s);
      commitLineups(l);
      setReady(true);
    });
    return () => {
      live = false;
    };
  }, [db, today, run, commitLineups, commitHistory]);

  // Persist every change of tonight's state, in order with the writes.
  useEffect(() => {
    if (!ready || state.date !== today) return;
    void run(() => saveTonight(db, state));
  }, [db, ready, state, today, run]);

  const prior = useMemo<History>(
    () => ({ ...history, sessions: history.sessions.filter(s => s.date < today) }),
    [history, today],
  );
  const input = useMemo<GroupInput>(() => ({ library: LIBRARY, history, today }), [history, today]);

  // The first list holding the exercise, else its natural role. An id a library rebuild dropped is an accessory.
  const roleOf = useCallback((id: string): Role => {
    const e = BY_ID.get(id);
    if (!e) return 'accessory';
    for (const g of GROUPS) {
      const pick = lineups[g]?.find(c => c.exerciseId === id);
      if (pick) return pick.role;
    }
    return naturalRole(e);
  }, [lineups]);
  const doneSets = useCallback((id: string): LoggedSet[] => tonightSets(history, today, id), [history, today]);

  // From history before tonight, so the target never moves mid-session, with the kept sets and rest and tonight's
  // plan on top. A first-time lift takes the weight chosen for tonight's first set, so later taps do not ask again.
  // Cached per exercise until something it reads changes, so unchanged cards keep the same target object.
  const plans = state.plans;
  const targets = useMemo(() => new Map<string, Target>(), [prior, today, roleOf, doneSets, prefs, plans]);
  const targetOf = useCallback((id: string): Target => {
    const cached = targets.get(id);
    if (cached) return cached;
    let t = targetFor(BY_ID.get(id)!, roleOf(id), prior, today, prefs[id] ?? NO_PREF);
    const plan = plans[id];
    if (plan) {
      t = {
        ...t, weight: plan.weight ?? t.weight, reps: plan.reps ?? t.reps, minutes: plan.minutes ?? t.minutes,
        needsWeight: t.needsWeight && plan.weight === null,
      };
    }
    if (t.needsWeight) {
      const chosen = doneSets(id).find(x => x.weight !== null)?.weight ?? null;
      if (chosen !== null) t = { ...t, weight: chosen, needsWeight: false };
    }
    targets.set(id, t);
    return t;
  }, [targets, prior, today, roleOf, prefs, plans, doneSets]);
  const doneRef = useRef(doneSets);
  doneRef.current = doneSets;
  const targetRef = useRef(targetOf);
  targetRef.current = targetOf;

  // Tonight's first and last set times, read back after each write lands (the sets carry their times only there).
  const refreshSpan = useCallback(async () => setSpan(await daySpan(db, today)), [db, today]);
  const reload = useCallback(async () => {
    commitHistory(await loadHistory(db));
    await refreshSpan();
  }, [db, commitHistory, refreshSpan]);
  // A background write: the screen already shows its result. If it fails (or the store refuses it), the screen
  // falls back to what the database holds.
  const write = useCallback((task: () => Promise<unknown>) => run(async () => {
    try {
      if ((await task()) === false) await reload();
      else await refreshSpan();
    } catch (e) {
      console.warn('a tonight write failed', e);
      await reload();
    }
  }), [run, reload, refreshSpan]);
  /** Tonight's sets of the exercise become `sets`, on screen now and in the database next. */
  const putSets = useCallback((id: string, sets: LoggedSet[], target: Target, intervals: boolean) => {
    commitHistory(withTonightSets(historyRef.current, today, id, sets, meta(target, intervals)));
  }, [today, commitHistory]);

  const setFeedback = useCallback((id: string, value: Feedback | null) => run(async () => {
    await saveFeedback(db, id, value);
    if (value === 'never') {
      await removeEverywhere(db, id);
      commitLineups(await loadLineups(db));
    }
    await reload();
  }), [db, run, reload, commitLineups]);

  // Past days: changed in the database first, then history reloads (rare, so no optimistic copy).
  const moveDay = useCallback((from: string, to: string, exerciseId: string | null) => run(async () => {
    await moveLogged(db, from, to, exerciseId);
    await reload();
  }), [db, run, reload]);
  const deleteDay = useCallback((date: string, exerciseId: string) => run(async () => {
    await deleteLogged(db, date, exerciseId);
    await reload();
  }), [db, run, reload]);

  const logNext = useCallback((id: string, target: Target, intervals: boolean) => {
    const done = tonightSets(historyRef.current, today, id);
    const index = done.length;
    if (index >= target.sets) return Promise.resolve();
    const set = setOf(target);
    putSets(id, [...done, set], target, intervals);
    tick();
    const now = Date.now();
    dispatch({ type: 'logged', now });
    if (target.restSeconds > 0) {
      dispatch({ type: 'restStart', rest: { seconds: target.restSeconds, exerciseId: id, set: index + 1, of: target.sets }, now });
    }
    return write(() => appendSet(db, today, id, set, meta(target, intervals), index));
  }, [db, today, dispatch, putSets, write]);

  const complete = useCallback((id: string, target: Target, intervals: boolean) => {
    const done = tonightSets(historyRef.current, today, id);
    if (done.length >= target.sets) return Promise.resolve();
    const sets = [...done, ...Array.from({ length: target.sets - done.length }, () => setOf(target))];
    putSets(id, sets, target, intervals);
    tick();
    dispatch({ type: 'logged', now: Date.now() });
    dispatch({ type: 'forgetRest', exerciseId: id });
    return write(() => replaceSets(db, today, id, sets, meta(target, intervals)));
  }, [db, today, dispatch, putSets, write]);

  const editSet = useCallback((id: string, index: number, set: LoggedSet, target: Target, intervals: boolean) => {
    const done = tonightSets(historyRef.current, today, id);
    if (index >= done.length) return Promise.resolve();
    const sets = done.map((x, i) => (i === index ? set : x));
    putSets(id, sets, target, intervals);
    dispatch({ type: 'logged', now: Date.now() });
    return write(() => replaceSets(db, today, id, sets, meta(target, intervals)));
  }, [db, today, dispatch, putSets, write]);

  const undo = useCallback((id: string) => {
    const target = targetRef.current(id);
    putSets(id, [], target, false);
    dispatch({ type: 'forgetRest', exerciseId: id });
    return write(() => removeExercise(db, today, id));
  }, [db, today, dispatch, putSets, write]);

  const keepPref = useCallback((id: string, patch: Partial<ExercisePref>) => {
    const next = { ...(prefsRef.current[id] ?? NO_PREF), ...patch };
    prefsRef.current = { ...prefsRef.current, [id]: next };
    setPrefs(prefsRef.current);
    return write(() => savePref(db, id, next));
  }, [db, write]);

  const setPlan = useCallback((id: string, plan: Plan, pref: Partial<ExercisePref>) => {
    dispatch({ type: 'plan', exerciseId: id, plan });
    return keepPref(id, pref);
  }, [dispatch, keepPref]);

  // Call inside `run` only. Seeds a never-seeded group from today's pick; an emptied group stays empty.
  const ensureSeeded = useCallback(async (group: GroupId) => {
    if (lineupsRef.current[group] !== undefined) return;
    await seedLineup(db, group, pickGroup({ library: LIBRARY, history: prior, today }, group).cards);
    commitLineups(await loadLineups(db));
  }, [db, prior, today, commitLineups]);

  const openGroup = useCallback((group: GroupId) => {
    dispatch({ type: 'open', group, now: Date.now() });
    void run(() => ensureSeeded(group));
  }, [dispatch, run, ensureSeeded]);

  const lineupOf = useCallback((group: GroupId): CardPick[] | null => lineups[group] ?? null, [lineups]);

  const addToLineup = useCallback((group: GroupId, exerciseId: string) => run(async () => {
    const e = BY_ID.get(exerciseId);
    if (!e) return;
    await ensureSeeded(group);
    const hasMain = (lineupsRef.current[group] ?? []).some(p => p.role === 'main');
    await storeAdd(db, group, { exerciseId, role: roleWhenAdded(e, group, hasMain) });
    commitLineups(await loadLineups(db));
  }), [db, run, ensureSeeded, commitLineups]);

  const removeFromLineup = useCallback((group: GroupId, exerciseId: string) => run(async () => {
    const removed = await storeRemove(db, group, exerciseId);
    commitLineups(await loadLineups(db));
    return removed;
  }), [db, run, commitLineups]);

  const restoreToLineup = useCallback((group: GroupId, pick: CardPick, position: number) => run(async () => {
    await storeRestore(db, group, pick, position);
    commitLineups(await loadLineups(db));
  }), [db, run, commitLineups]);

  const candidatesFor = useCallback((group: GroupId) => groupCandidates(input, group), [input]);

  // Extending one rest by KEEP_REST_AFTER or more makes that the exercise's rest from then on.
  const restPlus = useCallback((seconds: number) => {
    const rest = stateRef.current.rest;
    dispatch({ type: 'restPlus', seconds });
    if (!rest) return;
    const total = rest.seconds + seconds;
    if (total - targetRef.current(rest.exerciseId).restSeconds >= KEEP_REST_AFTER) void keepPref(rest.exerciseId, { restSeconds: total });
  }, [dispatch, keepPref]);
  const restSkip = useCallback(() => dispatch({ type: 'restEnd' }), [dispatch]);
  const reopenClaimed = useRef(false);
  const claimReopen = useCallback(() => {
    if (reopenClaimed.current) return false;
    reopenClaimed.current = true;
    return true;
  }, []);

  // The rest ends on its own.
  const endsAt = state.rest?.endsAt ?? null;
  useEffect(() => {
    if (endsAt === null) return;
    const id = setTimeout(() => {
      impact();
      dispatch({ type: 'restEnd' });
    }, Math.max(0, endsAt - Date.now()));
    return () => clearTimeout(id);
  }, [endsAt, dispatch]);

  // The notification follows the rest.
  useEffect(() => {
    if (!ready) return;
    const s = stateRef.current;
    const next = s.rest && s.rest.set < s.rest.of ? targetRef.current(s.rest.exerciseId) : null;
    const notice = restNotice(s, NAMES, timeOfDay, next);
    void (notice ? showRest(notice) : clearRest()).catch(e => console.warn('rest notification failed', e));
  }, [ready, endsAt]);

  // Notification actions, including the one that opened a killed app.
  const logRef = useRef(logNext);
  logRef.current = logNext;
  useEffect(() => {
    if (!ready) return;
    return onRestAction(action => {
      if (action === 'plus15') return dispatch({ type: 'restPlus', seconds: 15 });
      if (action === 'skip') return dispatch({ type: 'restEnd' });
      // The running rest, or the one that just ended: Complete set usually comes from the Rest over alert.
      const rest = stateRef.current.rest ?? stateRef.current.lastRest;
      if (!rest) return;
      const target = targetRef.current(rest.exerciseId);
      if (target.needsWeight) return;
      const e = BY_ID.get(rest.exerciseId);
      void logRef.current(rest.exerciseId, target, !!e && isInterval(e));
    });
  }, [ready, dispatch]);

  // One object per change of what it holds, so screens and memoised cards skip renders nothing caused.
  const api = useMemo<TonightApi>(() => ({
    ready, today, history, state, span, input, openGroup, lineupOf, addToLineup, removeFromLineup, restoreToLineup, candidatesFor, roleOf,
    targetOf, logNext, complete, editSet, setPlan, undo, restPlus, restSkip, doneSets, claimReopen, setFeedback, moveDay, deleteDay,
  }), [
    ready, today, history, state, span, input, openGroup, lineupOf, addToLineup, removeFromLineup, restoreToLineup, candidatesFor, roleOf,
    targetOf, logNext, complete, editSet, setPlan, undo, restPlus, restSkip, doneSets, claimReopen, setFeedback, moveDay, deleteDay,
  ]);
  return <TonightContext.Provider value={api}>{children}</TonightContext.Provider>;
}
