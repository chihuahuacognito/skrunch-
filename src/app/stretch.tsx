import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { GROUP_MUSCLES, GROUPS, tonightSummary } from '../builder';
import { BUDGET_TO_REGION, cooldown } from '../builder/parts';
import { ExercisePhoto } from '../features/photo/ExercisePhoto';
import { useTonight } from '../features/tonight/useTonight';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';
import { doseText } from '../ui/format';
import { LIBRARY } from '../ui/library';
import { ScreenHeader } from '../ui/ScreenHeader';

const NAMES = new Map(LIBRARY.map(e => [e.id, e.name]));

/** The daily desk reset, and a cool-down for tonight's groups (all regions when nothing was trained). Nothing is logged. */
export default function StretchScreen() {
  const router = useRouter();
  const { ready, input, today } = useTonight();
  const items = useMemo(() => {
    const trained = tonightSummary(input).groups;
    const groups = trained.length > 0 ? trained : GROUPS;
    const regions = [...new Set(groups.flatMap(g => GROUP_MUSCLES[g]).map(m => BUDGET_TO_REGION[m]))];
    return cooldown({ lib: LIBRARY, today, place: 'home', used: new Set() }, regions, 5).items;
  }, [input, today]);
  if (!ready) return <View testID="screen-stretch" style={styles.root} />;
  return (
    <SafeAreaView testID="screen-stretch" style={styles.root} edges={['top', 'left', 'right']}>
      <ScreenHeader title="Stretch" sub="Nothing here is logged" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <ScrollView style={styles.list} contentContainerStyle={styles.scroll}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Desk reset, 5 to 10 minutes"
          onPress={() => router.push('/desk')}
          style={({ pressed }) => [styles.desk, pressed && styles.pressed]}
        >
          <View style={styles.deskText}>
            <Text style={styles.deskName}>Desk reset</Text>
            <Text style={styles.deskSub}>Back, hips and hamstrings · 5-10 min</Text>
          </View>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={tokens.color.onpric} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9 6l6 6-6 6" />
          </Svg>
        </Pressable>
        <Text style={styles.section}>Cool-down</Text>
        {items.map(i => (
          <View key={i.exerciseId} testID={`cooldown-${i.exerciseId}`} style={styles.row}>
            <ExercisePhoto exerciseId={i.exerciseId} size={48} initial={NAMES.get(i.exerciseId)?.[0]} animate={false} webLink />
            <View style={styles.rowText}>
              <Text style={styles.rowName}>{NAMES.get(i.exerciseId) ?? i.exerciseId}</Text>
              <Text style={styles.sub}>{doseText(i.sets, i.dose)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: tokens.color.bg },
  list: { flex: 1 },
  scroll: { paddingTop: 2, paddingHorizontal: tokens.space.md, paddingBottom: tokens.space.xl, gap: tokens.space.sm },
  desk: {
    flexDirection: 'row', alignItems: 'center', gap: tokens.space.md, minHeight: 64, borderRadius: tokens.radius.tile,
    backgroundColor: tokens.color.pric, paddingVertical: 10, paddingLeft: tokens.space.lg, paddingRight: tokens.space.md,
  },
  pressed: { opacity: 0.85 },
  deskText: { flex: 1, gap: 2 },
  deskName: { color: tokens.color.onpric, fontSize: tokens.type.body, ...font(600) },
  deskSub: { color: tokens.color.onpric, fontSize: tokens.type.sub, ...font(400) },
  section: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(600), marginTop: tokens.space.xs, marginLeft: 4 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: tokens.space.md, backgroundColor: tokens.color.sc, borderRadius: tokens.radius.tile, padding: 10,
  },
  rowText: { flex: 1, gap: 1 },
  rowName: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  sub: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
});
