import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { Recency } from '../builder';
import { useMotion } from './motion';

const SIZE = 12;
const SPIN_MS = 1400;

/**
 * A tile's or legend chip's state mark (Soft spec, Animations): just = filled dot, recovering = spinner,
 * rested = dot inside a ring, never = dashed ring. Only the spinner moves, and not under reduce motion.
 */
export function StateIcon({ recency, color, testID, active = true }: { recency: Recency; color: string; testID?: string; active?: boolean }) {
  const id = testID ?? `icon-${recency}`;
  if (recency === 'just') return <View testID={id} style={[styles.box, { borderRadius: SIZE / 2, backgroundColor: color }]} />;
  if (recency === 'recovering') return <Spinner testID={id} color={color} active={active} />;
  if (recency === 'rested') {
    return (
      <View testID={id} style={[styles.box, styles.center]}>
        {/* 9 dp dot, 2 dp gap, 1.5 dp ring: the ring's outer edge is 9 + 2 x (2 + 1.5) = 16 dp, centred on the box. */}
        <View style={[styles.ring, { borderColor: color }]} />
        <View style={[styles.dot, { backgroundColor: color }]} />
      </View>
    );
  }
  return <View testID={id} style={[styles.box, styles.never, { borderColor: color }]} />;
}

function Spinner({ color, testID, active }: { color: string; testID: string; active: boolean }) {
  const motion = useMotion(active);
  const turn = useSharedValue(0);
  useEffect(() => {
    if (!motion) return;
    turn.value = withRepeat(withTiming(360, { duration: SPIN_MS, easing: Easing.linear }), -1);
    return () => cancelAnimation(turn);
  }, [motion, turn]);
  const spinning = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  const ring = [styles.box, styles.spinner, { borderColor: color, borderRightColor: 'transparent' }];
  return (
    <View testID={testID} style={styles.box}>
      {motion ? <Animated.View testID="spin" style={[ring, spinning]} /> : <View style={ring} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE },
  center: { alignItems: 'center', justifyContent: 'center' },
  dot: { width: 9, height: 9, borderRadius: 4.5 },
  ring: { position: 'absolute', width: 16, height: 16, borderRadius: 8, borderWidth: 1.5 },
  spinner: { borderRadius: SIZE / 2, borderWidth: 2.5 },
  never: { borderRadius: SIZE / 2, borderWidth: 1.5, borderStyle: 'dashed', opacity: 0.7 },
});
