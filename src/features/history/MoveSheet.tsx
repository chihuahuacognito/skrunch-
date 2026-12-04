import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { addDays } from '../../builder/dates';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { dayLabel } from '../../ui/labels';

/** What the sheet edits: one exercise on a day, or the whole day (exerciseId null). */
export interface MoveTarget { date: string; exerciseId: string | null; name: string }

function relative(date: string, today: string): string {
  if (date === today) return 'Today';
  if (date === addDays(today, -1)) return 'Yesterday';
  return dayLabel(date);
}

/**
 * Bottom sheet for a past log: step the date back or forward (never past today) and move it there, or delete the
 * exercise (a second tap confirms). Moving onto a day that already has it adds the sets to that day.
 */
export function MoveSheet({ target, today, onMove, onDelete, onClose }: {
  target: MoveTarget | null; today: string; onMove(to: string): void; onDelete(): void; onClose(): void;
}) {
  const [to, setTo] = useState(target?.date ?? today);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (target) setTo(target.date);
    setArmed(false);
  }, [target]);
  if (!target) return null;
  const atToday = to >= today;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityElementsHidden importantForAccessibility="no">
        <View />
      </Pressable>
      <View testID="move-sheet" style={styles.sheet}>
        <View style={styles.head}>
          <Text style={styles.title} numberOfLines={1}>{target.name}</Text>
          <Text style={styles.sub}>{`Logged ${dayLabel(target.date)}`}</Text>
        </View>
        <View style={styles.field}>
          <Text style={styles.label}>Date</Text>
          <View style={styles.stepper}>
            <Pressable accessibilityRole="button" accessibilityLabel="Day before" onPress={() => setTo(addDays(to, -1))} style={styles.btn}>
              <Text style={styles.btnText}>‹</Text>
            </Pressable>
            <Text testID="move-date" style={styles.date}>{relative(to, today)}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Day after"
              accessibilityState={{ disabled: atToday }}
              disabled={atToday}
              onPress={() => setTo(addDays(to, 1))}
              style={[styles.btn, atToday && styles.disabled]}
            >
              <Text style={styles.btnText}>›</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={to === target.date}
            onPress={() => onMove(to)}
            style={[styles.save, to === target.date && styles.disabled]}
          >
            <Text style={styles.saveText}>Move</Text>
          </Pressable>
        </View>
        {target.exerciseId ? (
          <Pressable accessibilityRole="button" onPress={armed ? onDelete : () => setArmed(true)} style={styles.delete}>
            <Text style={styles.deleteText}>{armed ? 'Tap again to delete' : 'Delete from this day'}</Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: tokens.color.sch, padding: tokens.space.lg, gap: tokens.space.md,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
  },
  head: { gap: 2 },
  title: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  sub: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  field: { gap: tokens.space.xs },
  label: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: tokens.space.sm },
  btn: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.color.schh },
  btnText: { color: tokens.color.on, fontSize: 24, ...font(500) },
  date: { flex: 1, textAlign: 'center', color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  actions: { flexDirection: 'row', gap: tokens.space.md, marginTop: tokens.space.xs },
  cancel: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 26, borderWidth: 1, borderColor: tokens.color.ol },
  cancelText: { color: tokens.color.on, fontSize: tokens.type.body, ...font(500) },
  save: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: tokens.color.pri },
  saveText: { color: tokens.color.onpri, fontSize: tokens.type.body, ...font(700) },
  disabled: { opacity: 0.4 },
  delete: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: tokens.color.onerrc, fontSize: tokens.type.sub, ...font(500) },
});
