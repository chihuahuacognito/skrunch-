import { useKeepAwake } from 'expo-keep-awake';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import type { Rest } from '../../tonight';
import { clock } from '../../ui/format';
import { Bar } from '../../ui/Panel';
import { useRemaining } from '../../ui/useRemaining';

/** The running rest as one dock row: label, clock, +15 s, Skip and a thin bar. Keeps the screen awake. */
export function RestRow({ rest, name, onPlus, onSkip }: { rest: Rest; name: string; onPlus(): void; onSkip(): void }) {
  useKeepAwake();
  // The provider ends the rest at endsAt; this only reads the clock for the display.
  const remaining = useRemaining(rest.endsAt, () => {}) ?? rest.seconds;
  return (
    <View testID="rest-panel" style={styles.row}>
      <View style={styles.head}>
        <View style={styles.what}>
          <Text style={styles.kicker}>REST</Text>
          <Text style={styles.sub} numberOfLines={1}>{`${name} · set ${rest.set} of ${rest.of}`}</Text>
        </View>
        <Text style={styles.time} accessibilityLiveRegion="polite">{clock(remaining)}</Text>
        <Pressable accessibilityRole="button" onPress={onPlus} style={styles.plus}>
          <Text style={styles.plusText}>+15 s</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onSkip} style={styles.skip}>
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      </View>
      <Bar fraction={rest.seconds > 0 ? remaining / rest.seconds : 0} color={tokens.color.onpric} height={4} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { backgroundColor: tokens.color.pric, borderRadius: 16, paddingTop: 8, paddingBottom: 10, paddingLeft: 14, paddingRight: 8, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  what: { flex: 1, minWidth: 0 },
  kicker: { color: tokens.color.onpric, fontSize: tokens.type.label, ...font(600), letterSpacing: 1 },
  sub: { color: tokens.color.onpric, fontSize: tokens.type.sub, ...font(400) },
  time: { color: tokens.color.onpric, fontSize: tokens.type.display, ...font(600), fontVariant: ['tabular-nums'] },
  plus: { minHeight: 44, paddingHorizontal: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.color.onpric },
  plusText: { color: tokens.color.pric, fontSize: tokens.type.sub, ...font(600) },
  skip: {
    minHeight: 44, paddingHorizontal: 12, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: tokens.color.onpric,
  },
  skipText: { color: tokens.color.onpric, fontSize: tokens.type.sub, ...font(500) },
});
