import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { setsText } from '../../ui/labels';

/** Sets this week (opens History), how many groups are behind, Zone 2 minutes (opens Cardio). Widths 1.3 : 1 : 1. */
export function StatBubbles({ totals, deload, zone2Minutes, zone2Target, onHistory, onCardio }: {
  totals: { sets: number; target: number; behind: number }; deload: boolean;
  zone2Minutes: number; zone2Target: number; onHistory(): void; onCardio(): void;
}) {
  const caption = deload ? 'deload week' : 'sets this week';
  return (
    <View style={styles.row}>
      <Bubble
        testID="bubble-sets"
        label={`${setsText(totals.sets)} of ${setsText(totals.target)} ${caption}. Open history`}
        onPress={onHistory}
        style={[styles.bubble, styles.sets]}
      >
        <View style={styles.numbers}>
          <Text testID="bubble-sets-value" numberOfLines={1} adjustsFontSizeToFit style={[styles.big, styles.shrink, { color: tokens.color.onpri }]}>{setsText(totals.sets)}</Text>
          <Text numberOfLines={1} style={[styles.of, { color: tokens.color.onpri }]}>{` / ${setsText(totals.target)}`}</Text>
        </View>
        <Text style={[styles.caption, { color: tokens.color.onpri }]}>{caption}</Text>
      </Bubble>
      <Bubble testID="bubble-behind" style={[styles.bubble, styles.behind]}>
        <Text testID="bubble-behind-value" numberOfLines={1} adjustsFontSizeToFit style={[styles.big, { color: tokens.color.onerrc }]}>{String(totals.behind)}</Text>
        <Text style={[styles.caption, { color: tokens.color.onerrc }]}>behind</Text>
      </Bubble>
      <Bubble
        testID="bubble-zone2"
        label={`Zone 2, ${zone2Minutes} of ${zone2Target} minutes. Open cardio`}
        onPress={onCardio}
        style={[styles.bubble, styles.zone2]}
      >
        <Text testID="bubble-zone2-value" numberOfLines={1} adjustsFontSizeToFit style={[styles.big, { color: tokens.color.on }]}>{`${zone2Minutes}/${zone2Target}`}</Text>
        <Text style={[styles.caption, { color: tokens.color.onv }]}>Zone 2 min</Text>
      </Bubble>
    </View>
  );
}

function Bubble({ testID, label, onPress, style, children }: {
  testID: string; label?: string; onPress?: () => void; style: StyleProp<ViewStyle>; children: React.ReactNode;
}) {
  if (!onPress) return <View testID={testID} style={style}>{children}</View>;
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [style, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: tokens.space.sm },
  bubble: { flex: 1, borderRadius: 28, paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center' },
  sets: {
    flex: 1.3, backgroundColor: tokens.color.pri,
    borderTopLeftRadius: 28, borderTopRightRadius: 28, borderBottomRightRadius: 28, borderBottomLeftRadius: 10,
  },
  behind: { backgroundColor: tokens.color.errc },
  zone2: { backgroundColor: tokens.color.sc },
  pressed: { opacity: 0.85 },
  numbers: { flexDirection: 'row', alignItems: 'baseline' },
  big: { ...font(800), fontSize: 28, fontVariant: ['tabular-nums'] },
  // The big number gives way to the ' / 82' beside it rather than wrapping (it shrinks to fit instead).
  shrink: { flexShrink: 1 },
  of: { ...font(700), fontSize: 15, fontVariant: ['tabular-nums'] },
  caption: { ...font(500), fontSize: 13 },
});
