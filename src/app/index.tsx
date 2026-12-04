import { useRouter } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { blockState, cardioWeek, groupStatus, tonightSummary } from '../builder';
import { ActionButtons } from '../features/home/ActionButtons';
import { tonightLabel, weekTotals } from '../features/home/derive';
import { FigureCard } from '../features/home/FigureCard';
import { MuscleTiles } from '../features/home/MuscleTiles';
import { StatBubbles } from '../features/home/StatBubbles';
import { TonightPill } from '../features/home/TonightPill';
import { useSelection } from '../features/home/useSelection';
import { useTonight } from '../features/tonight/useTonight';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';
import { versionText } from '../ui/version';

// Tunable: reopening the app this soon after the last action lands back in the last group (spec 6).
const REOPEN_MS = 45 * 60 * 1000;

/** Home: the week in three bubbles, the body figure, the muscle tiles; tonight so far, Cardio and Stretch at the bottom. */
export default function Home() {
  const router = useRouter();
  const { ready, input, today, history, state, claimReopen } = useTonight();
  const status = useMemo(() => groupStatus(input), [input]);
  const totals = useMemo(() => weekTotals(status), [status]);
  const cardio = useMemo(() => cardioWeek(input), [input]);
  const tonight = useMemo(() => tonightSummary(input), [input]);
  const deload = useMemo(() => blockState(history, today).deload, [history, today]);
  const { selected, select, open } = useSelection(g => router.push(`/group/${g}`));

  useEffect(() => {
    if (!ready || !claimReopen()) return;
    const recent = state.lastActionAt !== null && Date.now() - state.lastActionAt < REOPEN_MS;
    if (state.lastGroup && (state.rest || recent)) router.push(`/group/${state.lastGroup}`);
    // Only on the first ready render of this launch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  if (!ready) return <View style={styles.root} />;
  const pill = tonightLabel(tonight.groups, state.lastGroup);
  return (
    <SafeAreaView style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <StatBubbles
          totals={totals}
          deload={deload}
          zone2Minutes={cardio.zone2Minutes}
          zone2Target={cardio.zone2Target}
          onHistory={() => router.push('/history')}
          onCardio={() => router.push('/cardio')}
        />
        <FigureCard status={status} selected={selected} onSelect={select} />
        <MuscleTiles status={status} selected={selected} onOpen={open} />
        <View style={styles.bottom}>
          {tonight.sets > 0 ? (
            <TonightPill group={pill.group} extra={pill.extra} sets={tonight.sets} firstSetAt={state.firstSetAt} onPress={open} />
          ) : null}
          <ActionButtons onCardio={() => router.push('/cardio')} onStretch={() => router.push('/stretch')} />
          <Text testID="app-version" style={styles.version}>{versionText()}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  // flexGrow lets the bottom block sit at the bottom on a tall phone and scroll on a short one (plan, call 6).
  scroll: { flexGrow: 1, padding: 10, gap: 8 },
  bottom: { marginTop: 'auto', gap: 8 },
  version: { alignSelf: 'center', color: tokens.color.ol, fontSize: 11, ...font(400) },
});
