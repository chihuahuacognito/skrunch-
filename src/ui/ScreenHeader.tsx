import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { font } from '../theme/font';
import { tokens } from '../theme/tokens';

/**
 * The one fixed header every inner screen shares: back, title, an optional line under it, and stat chips on the right.
 * It never changes height, so the list under it scrolls without layout jumps.
 */
export function ScreenHeader({ title, sub, dot, onBack, testID, children }: {
  title: string; sub?: string; dot?: string; onBack(): void; testID?: string; children?: ReactNode;
}) {
  return (
    <View testID={testID} style={styles.row}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={onBack} style={styles.back}>
        <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={tokens.color.on} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 18l-6-6 6-6" />
        </Svg>
      </Pressable>
      <View style={styles.titles}>
        <Text style={styles.title} numberOfLines={1}>{title}</Text>
        {sub ? (
          <View style={styles.subRow}>
            {dot ? <View style={[styles.dot, { backgroundColor: dot }]} /> : null}
            <Text style={styles.sub} numberOfLines={1}>{sub}</Text>
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** A small stat on the header's right: the number over its label. `tone` tints it (ok = green, bad = red). */
export function StatChip({ value, label, tone, testID }: { value: string; label: string; tone?: 'ok' | 'bad'; testID?: string }) {
  const bg = tone === 'ok' ? tokens.color.okc : tone === 'bad' ? tokens.color.errc : tokens.color.sc;
  const on = tone === 'ok' ? tokens.color.onokc : tone === 'bad' ? tokens.color.onerrc : tokens.color.on;
  const onv = tone === 'ok' ? tokens.color.onokc : tone === 'bad' ? tokens.color.onerrc : tokens.color.onv;
  return (
    <View testID={testID} style={[styles.chip, { backgroundColor: bg }]}>
      <Text style={[styles.value, { color: on }]}>{value}</Text>
      <Text style={[styles.label, { color: onv }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 60, paddingVertical: 6, paddingLeft: 6, paddingRight: tokens.space.lg },
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  titles: { flex: 1, minWidth: 0, gap: 1 },
  title: { color: tokens.color.on, fontSize: tokens.type.title + 2, ...font(600) },
  subRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  sub: { flexShrink: 1, color: tokens.color.onv, fontSize: tokens.type.label, ...font(400) },
  chip: { minWidth: 58, alignItems: 'center', borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 },
  value: { fontSize: tokens.type.body, ...font(600), fontVariant: ['tabular-nums'] },
  label: { fontSize: 11, ...font(500) },
});
