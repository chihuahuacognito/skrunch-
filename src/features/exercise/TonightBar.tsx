import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import type { Span } from '../../store/log';
import { useSessionMinutes } from '../home/TonightPill';

/** One-line dock row: a Home icon button, a chip per group opened tonight (current one filled), and "N sets · M min". Scrolls sideways, never wraps. */
export function TonightBar({ opened, current, sets, span, onHome, onGroup }: {
  opened: GroupId[]; current: GroupId; sets: number; span: Span | null; onHome(): void; onGroup(g: GroupId): void;
}) {
  const minutes = useSessionMinutes(span);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      <Pressable testID="chip-home" accessibilityRole="button" accessibilityLabel="Home" onPress={onHome} style={styles.home}>
        <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={tokens.color.on} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
        </Svg>
      </Pressable>
      {opened.map(g => {
        const on = g === current;
        return (
          <Pressable
            key={g}
            testID={`chip-${g}`}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => !on && onGroup(g)}
            style={[styles.chip, on && styles.chipOn]}
          >
            <Text style={[styles.chipText, on && styles.chipTextOn]}>{GROUP_LABEL[g]}</Text>
          </Pressable>
        );
      })}
      <Text style={styles.count}>{`${sets} sets · ${minutes} min`}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, flexGrow: 1 },
  home: { width: 44, height: 44, borderRadius: 22, backgroundColor: tokens.color.schh, alignItems: 'center', justifyContent: 'center' },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: tokens.color.ol, justifyContent: 'center' },
  chipOn: { backgroundColor: tokens.color.pri, borderColor: tokens.color.pri },
  chipText: { color: tokens.color.on, fontSize: tokens.type.sub, ...font(500) },
  chipTextOn: { color: tokens.color.onpri, ...font(600) },
  count: { marginLeft: 'auto', paddingLeft: 8, color: tokens.color.onv, ...font(400), fontSize: tokens.type.sub, fontVariant: ['tabular-nums'] },
});
