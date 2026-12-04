import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';

/** One "Set N" button per planned set: done = filled with a check, next = outlined (the only enabled one), later = dim. */
export function SetButtons({ exerciseId, count, done, onTap }: {
  exerciseId: string; count: number; done: number; onTap(i: number): void;
}) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, i) => {
        const isDone = i < done;
        const next = i === done;
        const color = isDone ? tokens.color.onpri : next ? tokens.color.pri : tokens.color.ol;
        return (
          <Pressable
            key={i}
            testID={`set-${exerciseId}-${i}`}
            accessibilityRole="button"
            accessibilityLabel={isDone ? `Set ${i + 1} done` : next ? `Log set ${i + 1} and start rest` : `Set ${i + 1}, not yet`}
            accessibilityState={{ disabled: !next }}
            disabled={!next}
            onPress={() => onTap(i)}
            hitSlop={{ top: 6, bottom: 6 }}
            style={[styles.btn, isDone ? styles.done : next ? styles.next : styles.later]}
          >
            {isDone && (
              <Svg testID={`set-check-${exerciseId}-${i}`} width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M5 12.5l4.5 4.5L19 7.5" />
              </Svg>
            )}
            <Text style={[styles.label, { color }]}>{`Set ${i + 1}`}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: tokens.space.sm },
  btn: { flex: 1, height: 36, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  done: { backgroundColor: tokens.color.pri },
  next: { backgroundColor: 'rgba(203,184,255,0.12)', borderWidth: 2, borderColor: tokens.color.pri },
  later: { borderWidth: 1, borderColor: tokens.color.olv },
  label: { fontSize: tokens.type.sub, ...font(600) },
});
