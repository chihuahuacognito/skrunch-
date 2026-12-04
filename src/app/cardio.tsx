import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cardioPicks, cardioWeek, lastLogBefore } from '../builder';
import { daysBetween } from '../builder/dates';
import { DetailSheet } from '../features/exercise/DetailSheet';
import { lastText } from '../features/exercise/text';
import { useExerciseEditor } from '../features/exercise/useExerciseEditor';
import { LineupCard } from '../features/group/LineupCard';
import { RestRow } from '../features/group/RestRow';
import { useTonight } from '../features/tonight/useTonight';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';
import { LIBRARY } from '../ui/library';
import { ScreenHeader, StatChip } from '../ui/ScreenHeader';
import { useEvent } from '../ui/useEvent';

const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));

/** Zone 2 minutes toward the weekly target and the interval cap, then every Zone 2 and interval item. */
export default function CardioScreen() {
  const router = useRouter();
  const api = useTonight();
  const { ready, input, history, today, state } = api;
  const week = useMemo(() => cardioWeek(input), [input]);
  const picks = useMemo(() => cardioPicks(input), [input]);
  const editor = useExerciseEditor();
  const onSet = useEvent(editor.logNext);
  const onHold = useEvent(editor.openSet);
  const onEdit = useEvent(editor.openPlan);
  const onMarkAll = useEvent(editor.markAll);
  const onUndo = useEvent((id: string) => void api.undo(id));
  const onWatch = useEvent((id: string) => setDetail(id));
  const [detail, setDetail] = useState<string | null>(null);
  if (!ready) return <View testID="screen-cardio" style={styles.root} />;

  const last = (id: string) => {
    const l = lastLogBefore(id, history, today);
    return lastText(l ? { days: daysBetween(l.date, today), sets: l.log.sets } : null);
  };
  const card = (id: string) => {
    const e = BY_ID.get(id)!;
    const target = api.targetOf(id);
    return (
      <LineupCard
        key={id}
        exerciseId={id}
        name={e.name}
        target={target}
        done={api.doneSets(id)}
        last={last(id)}
        timed={target.minutes !== null}
        cue={!state.rest && state.lastRest?.exerciseId === id}
        onSet={onSet}
        onHold={onHold}
        onEdit={onEdit}
        onMarkAll={onMarkAll}
        onUndo={onUndo}
        onWatch={onWatch}
      />
    );
  };

  return (
    <SafeAreaView testID="screen-cardio" style={styles.root} edges={['top', 'left', 'right']}>
      <ScreenHeader testID="cardio-header" title="Cardio" sub="This week" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
        <StatChip testID="chip-zone2" value={`${week.zone2Minutes}/${week.zone2Target}`} label="zone 2 min" tone={week.zone2Minutes >= week.zone2Target ? 'ok' : undefined} />
        <StatChip testID="chip-intervals" value={`${week.intervalDays}/${week.intervalCap}`} label="intervals" />
      </ScreenHeader>
      <ScrollView style={styles.list} contentContainerStyle={styles.scroll}>
        <Text style={styles.section}>Zone 2</Text>
        {picks.zone2.map(card)}
        <Text style={styles.section}>Intervals</Text>
        {week.intervalDays >= week.intervalCap ? <Text style={styles.note}>{`${week.intervalDays} of ${week.intervalCap} done this week`}</Text> : null}
        {picks.intervals.map(card)}
      </ScrollView>
      {state.rest ? (
        <View style={styles.dock}>
          <RestRow rest={state.rest} name={BY_ID.get(state.rest.exerciseId)?.name ?? ''} onPlus={() => api.restPlus(15)} onSkip={api.restSkip} />
        </View>
      ) : null}
      {editor.sheet}
      <DetailSheet
        exercise={detail ? BY_ID.get(detail) ?? null : null}
        history={history}
        feedback={detail ? history.feedback[detail] : undefined}
        onFeedback={v => detail && void api.setFeedback(detail, v)}
        onClose={() => setDetail(null)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  list: { flex: 1 },
  scroll: { paddingTop: 2, paddingHorizontal: tokens.space.md, paddingBottom: tokens.space.lg, gap: tokens.space.sm },
  section: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(600), marginTop: tokens.space.xs, marginLeft: 4 },
  note: { color: tokens.color.onv, fontSize: tokens.type.label, ...font(400), marginLeft: 4 },
  dock: {
    backgroundColor: tokens.color.sch, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingTop: 10, paddingHorizontal: tokens.space.md,
    paddingBottom: 14,
  },
});
