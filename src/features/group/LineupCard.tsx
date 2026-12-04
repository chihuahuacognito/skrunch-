import { memo, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId, type LoggedSet, type Target } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { CardioTimer } from '../exercise/CardioTimer';
import { doneText, targetText } from '../exercise/text';
import { ExercisePhoto } from '../photo/ExercisePhoto';
import { SetButtons } from './SetButtons';

const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
// Tunable: a finished card stays open this long before folding, so fast taps never land on the card below.
const SETTLE_MS = 1200;

/**
 * Compact exercise card shared by the group and Cardio screens: photo, name, tappable target, last time, overflow menu
 * and one button per set (Start timer and Done for timed work). Folds to a green row once complete; tapping that row
 * opens it again. Remove shows only with `onRemove` and a `group`. Handlers take the exercise id, so a screen can pass
 * the same functions to every card and unchanged cards skip renders.
 */
export const LineupCard = memo(function LineupCard({
  exerciseId, name, group, target, done, last, cue, timed, onSet, onHold, onEdit, onMarkAll, onRemove, onUndo, onWatch,
}: {
  exerciseId: string; name: string; group?: GroupId; target: Target; done: LoggedSet[]; last: string; cue?: boolean; timed?: boolean;
  onSet(id: string): void; onHold(id: string, index: number): void; onEdit(id: string): void; onMarkAll(id: string): void;
  onRemove?(id: string): void; onUndo(id: string): void; onWatch(id: string): void;
}) {
  const [menu, setMenu] = useState(false);
  const pick = (fn: (id: string) => void) => () => { setMenu(false); fn(exerciseId); };
  const complete = done.length >= target.sets;
  const [open, setOpen] = useState(false);
  // Completed by a tap just now: stay open a moment (fast taps would otherwise hit the next card as this one folds).
  const [settling, setSettling] = useState(false);
  const wasComplete = useRef(complete);
  useEffect(() => {
    if (complete && !wasComplete.current) {
      setSettling(true);
      const t = setTimeout(() => setSettling(false), SETTLE_MS);
      wasComplete.current = complete;
      return () => clearTimeout(t);
    }
    if (!complete) setOpen(false);
    wasComplete.current = complete;
  }, [complete]);

  if (complete && !open && !settling) {
    return (
      <View testID={`lineup-card-${exerciseId}`} style={styles.doneRow}>
        <View style={styles.badge}>
          <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={tokens.color.okc} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
            <Path d={CHECK} />
          </Svg>
        </View>
        <Pressable
          testID={`open-${exerciseId}`}
          accessibilityRole="button"
          accessibilityLabel={`${name}, done. Open to change a set`}
          onPress={() => setOpen(true)}
          style={styles.doneText}
        >
          <Text style={[styles.name, { color: tokens.color.onokc }]}>{name}</Text>
          <Text style={[styles.sub, { color: tokens.color.onokc }]}>{doneText(done)}</Text>
        </Pressable>
        <Pressable testID={`undo-${exerciseId}`} accessibilityRole="button" accessibilityLabel="Undo" onPress={() => onUndo(exerciseId)} style={styles.undo}>
          <Text style={styles.undoText}>Undo</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View testID={`lineup-card-${exerciseId}`} style={styles.card}>
      <View style={styles.top}>
        <Pressable testID={`watch-${exerciseId}`} accessibilityRole="button" accessibilityLabel={`Watch ${name} demo`} onPress={() => onWatch(exerciseId)}>
          <ExercisePhoto exerciseId={exerciseId} size={48} group={group} initial={name[0]} animate={false} />
          <View style={styles.play}>
            <Svg width={10} height={10} viewBox="0 0 24 24" fill={tokens.color.on}>
              <Path d="M7 4.5v15l13-7.5z" />
            </Svg>
          </View>
        </Pressable>
        <View style={styles.text}>
          <Text style={styles.name} onPress={complete ? () => setOpen(false) : undefined}>{name}</Text>
          <Pressable
            testID={`target-${exerciseId}`}
            accessibilityRole="button"
            accessibilityLabel={`Edit ${name} target`}
            onPress={() => onEdit(exerciseId)}
            hitSlop={{ top: 8, bottom: 8 }}
            style={styles.target}
          >
            <Text style={styles.targetText}>{targetText(target)}</Text>
            <Text style={styles.sub}>{`${target.sets} sets`}</Text>
            <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={tokens.color.pri} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
            </Svg>
          </Pressable>
          <Text style={styles.sub}>{last}</Text>
        </View>
        <Pressable
          testID={`menu-${exerciseId}`}
          accessibilityRole="button"
          accessibilityLabel={`${name} options`}
          accessibilityState={{ expanded: menu }}
          onPress={() => setMenu(m => !m)}
          style={styles.more}
        >
          <Svg width={20} height={20} viewBox="0 0 24 24" fill={tokens.color.onv}>
            <Circle cx={12} cy={5} r={1.8} />
            <Circle cx={12} cy={12} r={1.8} />
            <Circle cx={12} cy={19} r={1.8} />
          </Svg>
        </Pressable>
      </View>
      {menu && (
        <View style={styles.menu}>
          <Pressable testID={`menu-edit-${exerciseId}`} accessibilityRole="button" onPress={pick(onEdit)} style={styles.item}>
            <Text style={styles.itemText}>Change weight, reps, sets or rest</Text>
          </Pressable>
          <Pressable testID={`menu-all-${exerciseId}`} accessibilityRole="button" onPress={pick(onMarkAll)} style={styles.item}>
            <Text style={styles.itemText}>Mark all sets done</Text>
          </Pressable>
          {onRemove && group ? (
            <Pressable testID={`menu-remove-${exerciseId}`} accessibilityRole="button" onPress={pick(onRemove)} style={styles.item}>
              <Text style={[styles.itemText, styles.remove]}>{`Remove from ${GROUP_LABEL[group]}`}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      {timed
        ? <CardioTimer exerciseId={exerciseId} onDone={() => onMarkAll(exerciseId)} />
        : <SetButtons exerciseId={exerciseId} count={target.sets} done={done} cue={cue} onTap={() => onSet(exerciseId)} onHold={i => onHold(exerciseId, i)} />}
    </View>
  );
});

const styles = StyleSheet.create({
  card: { backgroundColor: tokens.color.sc, borderRadius: tokens.radius.tile, padding: 10, gap: tokens.space.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: tokens.space.md },
  play: {
    position: 'absolute', right: 3, bottom: 3, width: 18, height: 18, borderRadius: 9,
    backgroundColor: 'rgba(22,18,30,0.85)', alignItems: 'center', justifyContent: 'center',
  },
  text: { flex: 1, gap: 1 },
  name: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  target: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  targetText: { color: tokens.color.on, fontSize: tokens.type.body + 2, ...font(600), fontVariant: ['tabular-nums'] },
  sub: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  more: { width: 40, height: 40, marginTop: -6, marginRight: -6, alignItems: 'center', justifyContent: 'center' },
  menu: { backgroundColor: tokens.color.schh, borderRadius: 16, paddingVertical: 6 },
  item: { minHeight: 48, justifyContent: 'center', paddingHorizontal: tokens.space.lg },
  itemText: { color: tokens.color.on, fontSize: tokens.type.body, ...font(400) },
  remove: { color: tokens.color.onerrc },
  doneRow: {
    backgroundColor: tokens.color.okc, borderRadius: tokens.radius.tile, minHeight: 60, flexDirection: 'row', alignItems: 'center',
    gap: tokens.space.md, paddingVertical: tokens.space.sm, paddingRight: tokens.space.sm, paddingLeft: tokens.space.md,
  },
  badge: { width: 32, height: 32, borderRadius: 16, backgroundColor: tokens.color.onokc, alignItems: 'center', justifyContent: 'center' },
  doneText: { flex: 1, gap: 2 },
  undo: { minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1, borderColor: tokens.color.onokc, justifyContent: 'center' },
  undoText: { color: tokens.color.onokc, fontSize: tokens.type.sub, ...font(500) },
});
