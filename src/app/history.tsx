import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GROUP_LABEL, trainingDaysList, type LoggedSet } from '../builder';
import { exportFileName, historyExport } from '../backup/export';
import { saveToFolder } from '../backup/saveFile';
import { setText } from '../features/exercise/text';
import { MoveSheet, type MoveTarget } from '../features/history/MoveSheet';
import { progressOf } from '../features/history/progress';
import { ProgressLine } from '../features/history/ProgressLine';
import { useTonight } from '../features/tonight/useTonight';
import { useDb } from '../store/DbContext';
import { dayTimes } from '../store/log';
import { useLoad } from '../ui/useLoad';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';
import { dayLabel } from '../ui/labels';
import { LIBRARY } from '../ui/library';
import { ScreenHeader } from '../ui/ScreenHeader';

const NAMES = new Map(LIBRARY.map(e => [e.id, e.name]));

type ExportState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'saved'; name: string } | { kind: 'failed' };

/** "60 kg × 6, 6, 6", "12 reps, 12, 10", "25 min". */
function setsLine(sets: LoggedSet[]): string {
  const [first, ...rest] = sets;
  if (first.seconds !== null || rest.length === 0) return setText(first);
  return `${setText(first)}, ${rest.map(s => s.reps).join(', ')}`;
}

/**
 * Training days, newest first; tap a day for its exercises, and an exercise for its progress line. Hold an exercise,
 * or use Change date, to move a log to another day or delete it. The one-tap export lives here.
 */
export default function HistoryScreen() {
  const router = useRouter();
  const db = useDb();
  const { ready, input, today, history, moveDay, deleteDay } = useTonight();
  const times = useLoad(() => dayTimes(db), [db, history]);
  const days = useMemo(() => trainingDaysList(input), [input]);
  const [open, setOpen] = useState<string | null>(null);
  const [chart, setChart] = useState<string | null>(null);
  const [editing, setEditing] = useState<MoveTarget | null>(null);
  const [exported, setExported] = useState<ExportState>({ kind: 'idle' });

  const exportHistory = async () => {
    setExported({ kind: 'busy' });
    try {
      const name = exportFileName(today);
      const result = await saveToFolder(db, name, await historyExport(db, new Date()));
      setExported(result === 'saved' ? { kind: 'saved', name } : { kind: 'idle' });
    } catch (e) {
      console.warn('export failed', e);
      setExported({ kind: 'failed' });
    }
  };

  const move = (to: string) => {
    if (!editing) return;
    void moveDay(editing.date, to, editing.exerciseId);
    setOpen(to);
    setChart(null);
    setEditing(null);
  };
  const remove = () => {
    if (!editing?.exerciseId) return;
    void deleteDay(editing.date, editing.exerciseId);
    setChart(null);
    setEditing(null);
  };

  if (!ready) return <View testID="screen-history" style={styles.root} />;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <SafeAreaView testID="screen-history" style={styles.root} edges={['top', 'left', 'right', 'bottom']}>
      <ScreenHeader title="History" sub={`${days.length} training ${days.length === 1 ? 'day' : 'days'}`} onBack={back} />
      <ScrollView style={styles.list} contentContainerStyle={styles.scroll}>
        {days.length === 0 ? (
          <View style={styles.day}><Text style={styles.sub}>Nothing logged yet</Text></View>
        ) : days.map(d => {
          const groups = d.groups.map(g => GROUP_LABEL[g]).join(', ') || 'Cardio';
          const expanded = open === d.date;
          const t = times?.[d.date];
          const minutes = t ? Math.round((t.last - t.first) / 60_000) : 0;
          return (
            <View key={d.date} style={styles.day}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setOpen(expanded ? null : d.date)} style={styles.dayHead}>
                <Text style={styles.dayText}>{`${dayLabel(d.date)} · ${groups}`}</Text>
                <Text style={styles.sub}>{`${d.sets} ${d.sets === 1 ? 'set' : 'sets'}${minutes > 0 ? ` · ${minutes} min` : ''}`}</Text>
              </Pressable>
              {expanded ? d.exercises.map((x, i) => {
                const key = `${d.date}-${x.exerciseId}`;
                const progress = chart === key ? progressOf(history, x.exerciseId) : null;
                const name = NAMES.get(x.exerciseId) ?? x.exerciseId;
                return (
                  <View key={`${x.exerciseId}-${i}`}>
                    <Pressable
                      testID={`history-ex-${x.exerciseId}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${name}, show progress`}
                      accessibilityHint="Hold to move it to another day or delete it"
                      onPress={() => setChart(chart === key ? null : key)}
                      onLongPress={() => setEditing({ date: d.date, exerciseId: x.exerciseId, name })}
                      style={styles.exRow}
                    >
                      <Text style={styles.exName} numberOfLines={1}>{name}</Text>
                      <Text style={styles.sub}>{setsLine(x.sets)}</Text>
                    </Pressable>
                    {progress ? <ProgressLine progress={progress} /> : null}
                  </View>
                );
              }) : null}
              {expanded ? (
                <View style={styles.dayFoot}>
                  <Text style={styles.hint}>Hold an exercise to move or delete it</Text>
                  <Pressable
                    testID={`move-day-${d.date}`}
                    accessibilityRole="button"
                    onPress={() => setEditing({ date: d.date, exerciseId: null, name: `Everything on ${dayLabel(d.date)}` })}
                    style={styles.dayAction}
                  >
                    <Text style={styles.dayActionText}>Change date</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        })}
      </ScrollView>
      <MoveSheet target={editing} today={today} onMove={move} onDelete={remove} onClose={() => setEditing(null)} />
      <View style={styles.footer}>
        {exported.kind === 'saved' ? <Text style={styles.status}>{`Saved ${exported.name}`}</Text> : null}
        {exported.kind === 'failed' ? <Text style={styles.status}>Export failed. Try again.</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={exported.kind === 'busy'}
          onPress={() => void exportHistory()}
          style={[styles.export, exported.kind === 'busy' && styles.busy]}
        >
          <Text style={styles.exportText}>Export history</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  list: { flex: 1 },
  scroll: { paddingTop: 2, paddingHorizontal: tokens.space.md, paddingBottom: tokens.space.lg, gap: tokens.space.sm },
  day: { backgroundColor: tokens.color.sc, borderRadius: tokens.radius.tile, paddingHorizontal: 14, paddingVertical: 4 },
  dayHead: { minHeight: 48, justifyContent: 'center', gap: 1, paddingVertical: 6 },
  dayText: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  exRow: { minHeight: 40, justifyContent: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tokens.color.olv, paddingVertical: 4 },
  exName: { color: tokens.color.on, fontSize: tokens.type.sub, ...font(500) },
  sub: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  dayFoot: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: tokens.space.sm,
    borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: tokens.color.olv, paddingVertical: 2,
  },
  hint: { flex: 1, color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400), opacity: 0.8 },
  dayAction: { minHeight: 44, justifyContent: 'center', paddingHorizontal: tokens.space.sm },
  dayActionText: { color: tokens.color.pri, fontSize: tokens.type.sub, ...font(600) },
  footer: { paddingHorizontal: tokens.space.md, paddingTop: tokens.space.sm, paddingBottom: tokens.space.md, gap: tokens.space.sm },
  status: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400), textAlign: 'center' },
  export: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: tokens.color.pri },
  busy: { opacity: 0.4 },
  exportText: { color: tokens.color.pri, fontSize: tokens.type.body, ...font(600) },
});
