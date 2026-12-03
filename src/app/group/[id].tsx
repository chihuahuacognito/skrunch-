import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import {
  GROUP_LABEL, GROUP_MUSCLES, GROUPS, INCREMENT_KG, groupCredit, isBodyweight, groupStatus, lastLogBefore, tonightSummary,
  type GroupId, type LoggedSet, type PlannedExercise, type Target,
} from '../../builder';
import { daysBetween } from '../../builder/dates';
import { BUDGET_TO_REGION, warmup } from '../../builder/parts';
import { DetailSheet, type DetailAction } from '../../features/exercise/DetailSheet';
import { EditSheet, type EditValues } from '../../features/exercise/EditSheet';
import { lastText, targetText } from '../../features/exercise/text';
import { TonightBar } from '../../features/exercise/TonightBar';
import { AddSheet, type AddRow } from '../../features/group/AddSheet';
import { GroupHeader } from '../../features/group/GroupHeader';
import { LineupCard } from '../../features/group/LineupCard';
import { RestRow } from '../../features/group/RestRow';
import { useTonight } from '../../features/tonight/useTonight';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { doseText } from '../../ui/format';
import { LIBRARY } from '../../ui/library';
import { Toast } from '../../ui/Toast';

// Tunable (spec 6.2): the soft "enough for tonight" mark, in direct sets for the group.
const ENOUGH_SETS = 8;
// The header goes mini past this scroll offset and back to full below the lower one (a gap, so it never flickers).
const COMPACT_AT = 40;
const FULL_BELOW = 8;

const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));
const NAMES = new Map(LIBRARY.map(e => [e.id, e.name]));

type Editing = { id: string; mode: 'weight' | 'full'; then?: 'dot' | 'complete'; index?: number };
type ToastState = { key: number; text: string; undo?: () => void };

const isGroup = (v: unknown): v is GroupId => typeof v === 'string' && (GROUPS as readonly string[]).includes(v);

/** One muscle group tonight: header, warm-up, the group's kept list of exercises, Add exercise, and the dock. */
export default function GroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const api = useTonight();
  const group = isGroup(id) ? id : null;
  const { ready, openGroup, claimReopen } = api;
  useEffect(() => {
    if (!ready || !group) return;
    // The launch already landed in a group, so Home must not reopen one later.
    claimReopen();
    openGroup(group);
    // Open once per group visit; openGroup changes identity as history reloads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, group]);
  if (!group) return <Redirect href="/" />;
  if (!ready) return <View style={styles.root} />;
  return <Group group={group} />;
}

/** "Removed Leg extension · your 2 sets tonight are kept", or "Removed Leg extension from Quads" with none logged. */
function removedText(name: string, group: GroupId, sets: number): string {
  if (sets === 0) return `Removed ${name} from ${GROUP_LABEL[group]}`;
  return sets === 1 ? `Removed ${name} · your 1 set tonight is kept` : `Removed ${name} · your ${sets} sets tonight are kept`;
}

function Group({ group }: { group: GroupId }) {
  const router = useRouter();
  const api = useTonight();
  const { input, state, today, history } = api;
  const label = GROUP_LABEL[group];
  const [editing, setEditing] = useState<Editing | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  // Bumped on each open, so the Add sheet mounts fresh with an empty search.
  const [addKey, setAddKey] = useState(0);
  // Added while the Add sheet is open: they stay in its list, marked as added.
  const [addedNow, setAddedNow] = useState<string[]>([]);
  const [compact, setCompact] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastKey = useRef(0);

  const status = useMemo(() => groupStatus(input)[group], [input, group]);
  const summary = useMemo(() => tonightSummary(input), [input]);
  const lineup = api.lineupOf(group);
  // A library rebuild may drop an id the list still holds: skip it here, keep the row stored.
  const cards = useMemo(() => (lineup ?? []).filter(c => BY_ID.has(c.exerciseId)), [lineup]);
  const listed = useMemo(() => new Set((lineup ?? []).map(c => c.exerciseId)), [lineup]);
  const warmupItems = useMemo(() => {
    const regions = [...new Set(GROUP_MUSCLES[group].map(m => BUDGET_TO_REGION[m]))];
    return warmup({ lib: LIBRARY, today, place: 'gym', used: new Set() }, regions, 3).items;
  }, [group, today]);
  const directTonight = history.sessions.filter(s => s.date === today).flatMap(s => s.exercises)
    .reduce((n, x) => n + (BY_ID.get(x.exerciseId) && groupCredit(BY_ID.get(x.exerciseId)!)[group] === 1 ? x.sets.length : 0), 0);

  const last = (id: string) => {
    const l = lastLogBefore(id, history, today);
    return lastText(l ? { days: daysBetween(l.date, today), sets: l.log.sets } : null);
  };

  const addRows: AddRow[] = useMemo(() => {
    if (!addOpen) return [];
    return api.candidatesFor(group)
      .filter(id => BY_ID.has(id) && (!listed.has(id) || addedNow.includes(id)))
      .map(id => ({ id, name: NAMES.get(id)!, sub: `${targetText(api.targetOf(id))} · ${last(id)}`, added: listed.has(id) }));
    // `last` reads history and today, which targetOf already tracks.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addOpen, api.candidatesFor, api.targetOf, group, listed, addedNow]);

  const onDot = (id: string, i: number) => {
    if (i !== api.doneSets(id).length) return;
    const t = api.targetOf(id);
    if (t.needsWeight) return setEditing({ id, mode: 'weight', then: 'dot', index: i });
    void api.logDot(id, i, t, false);
  };
  const onComplete = (id: string) => {
    const t = api.targetOf(id);
    if (t.needsWeight) return setEditing({ id, mode: 'weight', then: 'complete' });
    void api.complete(id, t, false);
  };
  const onRemove = async (id: string) => {
    const text = removedText(NAMES.get(id) ?? id, group, api.doneSets(id).length);
    const removed = await api.removeFromLineup(group, id);
    if (!removed) return;
    const undo = () => {
      setToast(null);
      void api.restoreToLineup(group, removed.pick, removed.position);
    };
    setToast({ key: ++toastKey.current, text, undo });
  };
  const add = (id: string) => {
    setAddedNow(a => (a.includes(id) ? a : [...a, id]));
    void api.addToLineup(group, id);
  };
  const onToggle = (id: string) => {
    if (listed.has(id)) void api.removeFromLineup(group, id);
    else add(id);
  };
  const openAdd = () => {
    setAddedNow([]);
    setAddKey(k => k + 1);
    setAddOpen(true);
  };
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y;
    setCompact(c => (y > COMPACT_AT ? true : y < FULL_BELOW ? false : c));
  };

  const detailAction: DetailAction | undefined = detail === null ? undefined
    : listed.has(detail) ? { kind: 'in' }
    : { kind: 'add', label: `Add to ${label}`, onPress: () => { add(detail); setDetail(null); } };

  const editTarget: Target | null = editing ? api.targetOf(editing.id) : null;
  const editDone: LoggedSet[] = editing ? api.doneSets(editing.id) : [];
  const editExercise = editing ? BY_ID.get(editing.id) : undefined;
  const editInitial: EditValues = editTarget ? {
    weight: editDone[0]?.weight ?? editTarget.weight ?? (editExercise?.equipment[0] === 'barbell' ? 20 : 10),
    reps: editTarget.reps === null ? null : editDone[0]?.reps ?? editTarget.reps,
    minutes: editTarget.minutes === null ? null : editDone[0]?.seconds ? Math.round(editDone[0].seconds / 60) : editTarget.minutes,
    // Sets done tonight so far: opening Edit before any set and saving must not mark the exercise completed.
    sets: editDone.length,
  } : { weight: null, reps: null, minutes: null, sets: 0 };
  // Loaded lifts always show their weight, even one once saved at 0 kg; bodyweight lifts never do.
  const showWeight = !!editExercise && !isBodyweight(editExercise);
  const save = (v: EditValues) => {
    if (!editing || !editTarget) return;
    const { id } = editing;
    setEditing(null);
    if (editing.mode === 'weight') {
      const t = { ...editTarget, weight: v.weight, needsWeight: false };
      if (editing.then === 'dot') void api.logDot(id, editing.index ?? 0, t, false);
      else void api.complete(id, t, false);
      return;
    }
    const set: LoggedSet = { weight: showWeight ? v.weight : editTarget.weight, reps: v.reps, seconds: v.minutes === null ? null : v.minutes * 60 };
    void api.edit(id, Array.from({ length: v.sets }, () => set), editTarget, false);
  };

  const home = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView testID={`screen-group-${group}`} style={styles.root} edges={['top', 'left', 'right']}>
      <GroupHeader group={group} status={status} tonight={directTonight} enough={ENOUGH_SETS} compact={compact} onBack={home} />
      <ScrollView testID="group-scroll" style={styles.list} contentContainerStyle={styles.scroll} onScroll={onScroll} scrollEventThrottle={16}>
        {lineup !== null ? (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Exercises</Text>
              <Text style={styles.sectionNote}>Adds and removes are kept for next time</Text>
            </View>
            {summary.sets === 0 && cards.length > 0 && warmupItems.length > 0 ? <WarmupRow items={warmupItems} /> : null}
            {cards.map(({ exerciseId: id }) => (
              <LineupCard
                key={id}
                exerciseId={id}
                name={NAMES.get(id)!}
                group={group}
                target={api.targetOf(id)}
                done={api.doneSets(id)}
                last={last(id)}
                onSet={i => onDot(id, i)}
                onEdit={() => setEditing({ id, mode: 'full' })}
                onMarkAll={() => onComplete(id)}
                onRemove={() => void onRemove(id)}
                onUndo={() => void api.undo(id)}
                onWatch={() => setDetail(id)}
              />
            ))}
            <Pressable testID="add-exercise" accessibilityRole="button" onPress={openAdd} style={styles.add}>
              <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={tokens.color.pri} strokeWidth={2.4} strokeLinecap="round">
                <Path d="M12 5v14M5 12h14" />
              </Svg>
              <Text style={styles.addText}>Add exercise</Text>
            </Pressable>
          </>
        ) : null}
      </ScrollView>
      <View style={styles.dock}>
        {toast ? (
          <Toast
            key={toast.key}
            text={toast.text}
            actionLabel={toast.undo ? 'Undo' : undefined}
            onAction={toast.undo}
            onHide={() => setToast(t => (t?.key === toast.key ? null : t))}
          />
        ) : null}
        {state.rest ? (
          <RestRow rest={state.rest} name={NAMES.get(state.rest.exerciseId) ?? state.rest.exerciseId} onPlus={() => api.restPlus(15)} onSkip={api.restSkip} />
        ) : null}
        <TonightBar
          opened={state.opened}
          current={group}
          sets={summary.sets}
          firstSetAt={state.firstSetAt}
          onHome={home}
          onGroup={g => router.replace(`/group/${g}`)}
        />
      </View>
      <EditSheet
        visible={editing !== null}
        mode={editing?.mode ?? 'full'}
        title={editing ? (editing.mode === 'weight' ? `Weight for ${NAMES.get(editing.id)}` : `Edit ${NAMES.get(editing.id)}`) : ''}
        initial={editInitial}
        showWeight={showWeight}
        weightStep={INCREMENT_KG[editExercise?.equipment[0] ?? 'other']}
        maxSets={editTarget?.sets ?? 3}
        onSave={save}
        onClose={() => setEditing(null)}
      />
      {/* Stepped aside while the demo is up, so only one sheet is presented at a time; it comes back as it was. */}
      <AddSheet
        key={addKey}
        visible={addOpen && detail === null}
        group={group}
        rows={addRows}
        onToggle={onToggle}
        onWatch={setDetail}
        onClose={() => setAddOpen(false)}
      />
      <DetailSheet
        exercise={detail ? BY_ID.get(detail) ?? null : null}
        group={group}
        history={history}
        feedback={detail ? history.feedback[detail] : undefined}
        onFeedback={v => detail && void api.setFeedback(detail, v)}
        onClose={() => setDetail(null)}
        action={detailAction}
      />
    </SafeAreaView>
  );
}

/** "Warm-up · 3 moves · ~5 min" in one slim row; opens to the moves. Nothing is logged. */
function WarmupRow({ items }: { items: PlannedExercise[] }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.warm}>
      <Pressable
        testID="warmup-row"
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(o => !o)}
        style={styles.warmHead}
      >
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={tokens.color.recov} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M12 3c2 3 5 5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-7.5z" />
        </Svg>
        <Text style={styles.warmTitle}>{`Warm-up · ${items.length} moves · ~5 min`}</Text>
        <View style={open ? styles.flip : undefined}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={tokens.color.onv} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M6 9l6 6 6-6" />
          </Svg>
        </View>
      </Pressable>
      {open ? (
        <View style={styles.warmItems}>
          {items.map(i => (
            <Text key={i.exerciseId} style={styles.warmItem}>{`${NAMES.get(i.exerciseId) ?? i.exerciseId} · ${doseText(i.sets, i.dose)}`}</Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  list: { flex: 1 },
  scroll: { paddingTop: 4, paddingHorizontal: tokens.space.lg, paddingBottom: tokens.space.lg, gap: 10 },
  section: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: tokens.space.sm, paddingHorizontal: 4 },
  sectionTitle: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  sectionNote: { flexShrink: 1, color: tokens.color.onv, fontSize: tokens.type.label, ...font(400) },
  warm: { backgroundColor: tokens.color.sc, borderRadius: tokens.radius.tile },
  warmHead: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: tokens.space.md },
  warmTitle: { flex: 1, color: tokens.color.on, fontSize: tokens.type.sub, ...font(400) },
  flip: { transform: [{ rotate: '180deg' }] },
  warmItems: { gap: 6, paddingLeft: 40, paddingRight: tokens.space.md, paddingBottom: tokens.space.md },
  warmItem: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  add: {
    minHeight: 52, borderRadius: tokens.radius.tile, borderWidth: 1.5, borderStyle: 'dashed', borderColor: tokens.color.olv,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: tokens.space.sm,
  },
  addText: { color: tokens.color.pri, fontSize: tokens.type.body, ...font(600) },
  dock: {
    backgroundColor: tokens.color.sch, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10, paddingHorizontal: tokens.space.md,
    paddingBottom: 14, gap: tokens.space.sm,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: -6 }, elevation: 12,
  },
});
