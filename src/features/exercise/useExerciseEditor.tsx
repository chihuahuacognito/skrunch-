import { useState } from 'react';
import { INCREMENT_KG, isBodyweight, type Target } from '../../builder';
import { isInterval } from '../../builder/parts';
import { LIBRARY } from '../../ui/library';
import { useTonight } from '../tonight/useTonight';
import { EditSheet, type EditMode, type EditValues } from './EditSheet';

const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));

type Editing =
  | { mode: 'weight'; id: string; then: 'next' | 'all' }
  | { mode: 'plan'; id: string }
  | { mode: 'set'; id: string; index: number };

/**
 * Everything the group and Cardio screens share about logging and editing an exercise: a tap logs the next set (asking
 * for the weight first on a first-time lift), Mark all, the plan sheet (weight, reps or minutes, kept sets and rest)
 * and correcting one logged set. Render `sheet` once.
 */
export function useExerciseEditor() {
  const api = useTonight();
  const [editing, setEditing] = useState<Editing | null>(null);
  const intervals = (id: string) => {
    const e = BY_ID.get(id);
    return !!e && isInterval(e);
  };

  const logNext = (id: string) => {
    const t = api.targetOf(id);
    if (api.doneSets(id).length >= t.sets) return;
    if (t.needsWeight) return setEditing({ mode: 'weight', id, then: 'next' });
    void api.logNext(id, t, intervals(id));
  };
  const markAll = (id: string) => {
    const t = api.targetOf(id);
    if (t.needsWeight) return setEditing({ mode: 'weight', id, then: 'all' });
    void api.complete(id, t, intervals(id));
  };
  const openPlan = (id: string) => setEditing({ mode: 'plan', id });
  const openSet = (id: string, index: number) => setEditing({ mode: 'set', id, index });

  const id = editing?.id ?? null;
  const e = id ? BY_ID.get(id) : undefined;
  const target: Target | null = id ? api.targetOf(id) : null;
  const done = id ? api.doneSets(id) : [];
  const showWeight = !!e && !isBodyweight(e) && e.type !== 'conditioning';
  const timed = target?.minutes !== null;
  const initial: EditValues = !target || !editing ? { weight: null, reps: null, minutes: null, sets: null, rest: null }
    : editing.mode === 'set' ? {
      weight: done[editing.index]?.weight ?? target.weight,
      reps: target.reps === null ? null : done[editing.index]?.reps ?? target.reps,
      minutes: target.minutes === null ? null : Math.round((done[editing.index]?.seconds ?? target.minutes * 60) / 60),
      sets: null, rest: null,
    } : {
      weight: target.weight ?? (e?.equipment[0] === 'barbell' ? 20 : 10),
      reps: target.reps,
      minutes: target.minutes,
      sets: timed ? null : target.sets,
      rest: timed ? null : target.restSeconds,
    };

  const save = (v: EditValues) => {
    if (!editing || !target || !id) return;
    setEditing(null);
    const weight = showWeight ? v.weight : null;
    if (editing.mode === 'weight') {
      void api.setPlan(id, { weight, reps: null, minutes: null }, {});
      const t = { ...target, weight, needsWeight: false };
      void (editing.then === 'next' ? api.logNext(id, t, intervals(id)) : api.complete(id, t, intervals(id)));
      return;
    }
    if (editing.mode === 'set') {
      const set = { weight: showWeight ? v.weight : done[editing.index]?.weight ?? null, reps: v.reps, seconds: v.minutes === null ? null : v.minutes * 60 };
      void api.editSet(id, editing.index, set, target, intervals(id));
      return;
    }
    // Only a changed count or rest is kept, so a deload week's 2 sets never become the default.
    void api.setPlan(id, { weight, reps: v.reps, minutes: v.minutes }, {
      ...(v.sets !== null && v.sets !== target.sets ? { sets: v.sets } : {}),
      ...(v.rest !== null && v.rest !== target.restSeconds ? { restSeconds: v.rest } : {}),
    });
  };

  const name = e?.name ?? '';
  const titles: Record<EditMode, string> = {
    weight: `Weight for ${name}`,
    plan: name,
    set: editing?.mode === 'set' ? `${name} · set ${editing.index + 1}` : name,
  };
  const sheet = (
    <EditSheet
      visible={editing !== null}
      mode={editing?.mode ?? 'plan'}
      title={titles[editing?.mode ?? 'plan']}
      initial={initial}
      showWeight={showWeight}
      weightStep={INCREMENT_KG[e?.equipment[0] ?? 'other']}
      minSets={done.length}
      onSave={save}
      onClose={() => setEditing(null)}
    />
  );
  return { logNext, markAll, openPlan, openSet, sheet };
}
