import { memo, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import type { LoggedSet } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * One button per planned set. Any tap logs the next set, so tapping fast fills them one by one. A done set shows the
 * reps logged; holding it corrects that set. `cue` lights the next set up (its rest just ended).
 */
export const SetButtons = memo(function SetButtons({ exerciseId, count, done, cue, onTap, onHold }: {
  exerciseId: string; count: number; done: LoggedSet[]; cue?: boolean; onTap(): void; onHold(index: number): void;
}) {
  return (
    <View style={styles.row}>
      {Array.from({ length: count }, (_, i) => (
        <SetButton
          key={i}
          exerciseId={exerciseId}
          index={i}
          set={done[i]}
          next={i === done.length}
          cue={!!cue && i === done.length}
          onTap={onTap}
          onHold={onHold}
        />
      ))}
    </View>
  );
});

function SetButton({ exerciseId, index, set, next, cue, onTap, onHold }: {
  exerciseId: string; index: number; set: LoggedSet | undefined; next: boolean; cue: boolean; onTap(): void; onHold(i: number): void;
}) {
  const isDone = set !== undefined;
  // A short pop the moment the set fills: the tap feels answered before anything else moves.
  const scale = useSharedValue(1);
  const wasDone = useRef(isDone);
  useEffect(() => {
    if (isDone && !wasDone.current) scale.value = withSequence(withTiming(1.1, { duration: 70 }), withTiming(1, { duration: 130 }));
    wasDone.current = isDone;
  }, [isDone, scale]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const color = isDone ? tokens.color.onpri : cue ? tokens.color.onpri : next ? tokens.color.pri : tokens.color.ol;
  const label = isDone ? (set.reps !== null ? `${set.reps}` : 'Done') : `Set ${index + 1}`;
  return (
    <AnimatedPressable
      testID={`set-${exerciseId}-${index}`}
      accessibilityRole="button"
      accessibilityLabel={isDone ? `Set ${index + 1} done${set.reps !== null ? `, ${set.reps} reps` : ''}. Hold to change it` : 'Log the next set and start rest'}
      onPress={onTap}
      onLongPress={isDone ? () => onHold(index) : undefined}
      delayLongPress={350}
      hitSlop={{ top: 6, bottom: 6 }}
      style={[styles.btn, isDone ? styles.done : cue ? styles.cue : next ? styles.next : styles.later, pop]}
    >
      {isDone && (
        <Svg testID={`set-check-${exerciseId}-${index}`} width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M5 12.5l4.5 4.5L19 7.5" />
        </Svg>
      )}
      <Text style={[styles.label, { color }]}>{label}</Text>
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: tokens.space.sm },
  btn: { flex: 1, height: 36, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  done: { backgroundColor: tokens.color.pri },
  next: { backgroundColor: 'rgba(203,184,255,0.12)', borderWidth: 2, borderColor: tokens.color.pri },
  cue: { backgroundColor: tokens.color.rest },
  later: { borderWidth: 1, borderColor: tokens.color.olv },
  label: { fontSize: tokens.type.sub, ...font(600), fontVariant: ['tabular-nums'] },
});
