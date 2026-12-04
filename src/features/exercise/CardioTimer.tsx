import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { clock } from '../../ui/format';

/**
 * Timed cardio's action row: an optional elapsed-time timer (shown while the app is open, never logs) and Done, which
 * logs the target. No notification, so nothing fights the locked phone.
 */
export function CardioTimer({ exerciseId, onDone }: { exerciseId: string; onDone(): void }) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  const running = startedAt !== null;
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        hitSlop={{ top: 6, bottom: 6 }}
        onPress={() => {
          setNow(Date.now());
          setStartedAt(running ? null : Date.now());
        }}
        style={[styles.btn, styles.timer, running && styles.running]}
      >
        <Text style={[styles.label, { color: running ? tokens.color.onpric : tokens.color.pri }]}>
          {running ? `Stop · ${clock((now - startedAt) / 1000)}` : 'Start timer'}
        </Text>
      </Pressable>
      <Pressable
        testID={`complete-${exerciseId}`}
        accessibilityRole="button"
        accessibilityLabel="Done, log it"
        hitSlop={{ top: 6, bottom: 6 }}
        onPress={onDone}
        style={[styles.btn, styles.done]}
      >
        <Text style={[styles.label, { color: tokens.color.onpri }]}>Done</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: tokens.space.sm },
  btn: { flex: 1, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  timer: { backgroundColor: 'rgba(203,184,255,0.12)', borderWidth: 2, borderColor: tokens.color.pri },
  running: { backgroundColor: tokens.color.pric, borderColor: tokens.color.pric },
  done: { backgroundColor: tokens.color.pri },
  label: { fontSize: tokens.type.sub, ...font(600), fontVariant: ['tabular-nums'] },
});
