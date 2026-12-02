import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';

const HEART = 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM5 12h3l2-3 3 6 2-3h4';
const FIGURE = 'M12 4.5a1.5 1.5 0 1 0 0-.01M5 8h14M12 8v6M8 21l4-7 4 7';

/** Cardio and Stretch, side by side at the bottom of Home. */
export function ActionButtons({ onCardio, onStretch }: { onCardio(): void; onStretch(): void }) {
  return (
    <View style={styles.row}>
      <Action icon={HEART} label="Cardio" a11y="Cardio" onPress={onCardio} />
      <Action icon={FIGURE} label="Stretch" a11y="Stretch, desk and back routine" onPress={onStretch} />
    </View>
  );
}

function Action({ icon, label, a11y, onPress }: { icon: string; label: string; a11y: string; onPress(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={tokens.color.on} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d={icon} />
      </Svg>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: tokens.space.sm },
  button: {
    flex: 1, height: 52, borderRadius: 28, backgroundColor: tokens.color.sc,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: tokens.space.sm,
  },
  pressed: { backgroundColor: tokens.color.schh },
  label: { color: tokens.color.on, ...font(500), fontSize: 16 },
});
