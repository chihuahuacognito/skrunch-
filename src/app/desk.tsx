import { useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { buildDeskReset } from '../builder';
import { ExercisePhoto } from '../features/photo/ExercisePhoto';
import { impact } from '../haptics';
import { useToday } from '../ui/useToday';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';
import { doseText } from '../ui/format';
import { LIBRARY } from '../ui/library';
import { Panel } from '../ui/Panel';
import { useCountdown } from '../ui/useCountdown';

const BY_ID = new Map(LIBRARY.map(e => [e.id, e]));

/** The desk reset, one item at a time. Holds have a timer that moves on by itself. Nothing is saved. */
export default function DeskScreen() {
  // Holds run hands-free; a screen timeout would lock the phone mid-hold.
  useKeepAwake();
  const router = useRouter();
  const today = useToday();
  const items = useMemo(() => buildDeskReset(LIBRARY, today).blocks.flatMap(b => b.items), [today]);
  const [index, setIndex] = useState(0);
  const timer = useCountdown(() => {
    impact();
    setIndex(i => Math.min(i + 1, items.length - 1));
  });

  const item = items[index];
  const exercise = BY_ID.get(item.exerciseId);
  const last = index === items.length - 1;

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const go = (to: number) => {
    timer.stop();
    setIndex(to);
  };

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.top}>
        <Text style={styles.kicker}>DESK RESET</Text>
        <Text style={styles.count}>{`${index + 1} / ${items.length}`}</Text>
      </View>
      <Panel style={styles.body}>
        <View style={styles.photo}>
          <ExercisePhoto exerciseId={item.exerciseId} size={200} initial={exercise?.name[0]} webLink />
        </View>
        <Text style={styles.name}>{exercise?.name ?? item.exerciseId}</Text>
        <Text style={styles.dose}>{doseText(item.sets, item.dose)}</Text>
        {exercise?.instructions.slice(0, 2).map((line, i) => (
          <Text key={i} style={styles.instruction}>{line}</Text>
        ))}
        {item.dose.format === 'hold' ? (
          timer.remaining !== null ? (
            <Text style={styles.timer} accessibilityLiveRegion="polite">{`${timer.remaining}`}</Text>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Start ${item.dose.seconds} s`}
              onPress={() => item.dose.format === 'hold' && timer.start(item.dose.seconds)}
              style={styles.startHold}
            >
              <Text style={styles.startHoldText}>{`Start ${item.dose.seconds} s`}</Text>
            </Pressable>
          )
        ) : null}
      </Panel>
      <View style={styles.nav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          disabled={index === 0}
          onPress={() => go(index - 1)}
          style={[styles.navButton, index === 0 && styles.hidden]}
        >
          <Text style={styles.navText}>Back</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={last ? 'Done' : 'Next'}
          onPress={() => (last ? (timer.stop(), leave()) : go(index + 1))}
          style={[styles.navButton, styles.primary]}
        >
          <Text style={[styles.navText, styles.primaryText]}>{last ? 'Done' : 'Next'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg, padding: tokens.space.md, gap: tokens.space.md },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 4 },
  kicker: { color: tokens.color.onv, fontSize: tokens.font.size.label, ...font(700), letterSpacing: 1 },
  count: { color: tokens.color.onv, ...font(400), fontSize: tokens.font.size.body, fontVariant: ['tabular-nums'] },
  body: { flex: 1, justifyContent: 'center', gap: tokens.space.md, paddingHorizontal: tokens.space.lg },
  photo: { alignItems: 'center' },
  name: { color: tokens.color.on, fontSize: tokens.font.size.title, ...font(500) },
  dose: { color: tokens.color.on, ...font(400), fontSize: tokens.font.size.name },
  instruction: { color: tokens.color.onv, ...font(400), fontSize: tokens.font.size.body, lineHeight: 22 },
  timer: { color: tokens.color.on, fontSize: 72, ...font(700), fontVariant: ['tabular-nums'] },
  startHold: {
    alignSelf: 'flex-start', minHeight: 48, justifyContent: 'center', paddingHorizontal: tokens.space.lg,
    borderRadius: 24, borderColor: tokens.color.pri, borderWidth: 2,
  },
  startHoldText: { color: tokens.color.on, fontSize: tokens.font.size.body, ...font(500) },
  nav: { flexDirection: 'row', justifyContent: 'space-between', gap: tokens.space.md },
  navButton: { flex: 1, minHeight: 56, borderRadius: tokens.radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.color.sch },
  hidden: { opacity: 0 },
  primary: { backgroundColor: tokens.color.pri },
  navText: { color: tokens.color.on, fontSize: 17, ...font(500) },
  primaryText: { color: tokens.color.onpri },
});
