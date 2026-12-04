import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { EXERCISE_IMAGES } from '../../ui/images';
import { LIBRARY } from '../../ui/library';
import { imageSearchUrl } from '../../ui/webSearch';

const NAMES = new Map(LIBRARY.map(e => [e.id, e.name]));

// Tunable: how long each photo shows, and the cross-fade between them.
const FRAME_MS = 1200;
const FADE_MS = 140;

/**
 * The library's start and end photo, alternating like a slow GIF. Still (start photo) when animate is false, Reduce
 * Motion is on, or the app is in the background. Exercises without photos show the group's (or the given) initial,
 * or with webLink a globe that opens an image search in the browser (only where the box isn't already a button).
 */
export function ExercisePhoto({ exerciseId, size, group, initial, animate = true, webLink = false }: {
  exerciseId: string; size: number; group?: GroupId; initial?: string; animate?: boolean; webLink?: boolean;
}) {
  const frames = EXERCISE_IMAGES[exerciseId];
  const box = { width: size, height: size, borderRadius: tokens.radius.inner };
  const name = NAMES.get(exerciseId);
  if (!frames && webLink && name) {
    return (
      <Pressable
        testID="photo-web"
        accessibilityRole="link"
        accessibilityLabel={`Search the web for ${name} photos`}
        onPress={() => void Linking.openURL(imageSearchUrl(name))}
        style={[styles.well, box, styles.center, styles.web]}
      >
        <Svg width={Math.min(28, size * 0.4)} height={Math.min(28, size * 0.4)} viewBox="0 0 24 24" fill="none" stroke={tokens.color.onv} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx={12} cy={12} r={10} />
          <Path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" />
        </Svg>
        {size >= 48 ? <Text style={styles.webLabel}>Web</Text> : null}
      </Pressable>
    );
  }
  if (!frames) {
    return (
      <View testID="photo-placeholder" style={[styles.well, box, styles.center]}>
        <Text style={styles.initial}>{initial ?? (group ? GROUP_LABEL[group][0] : '')}</Text>
      </View>
    );
  }
  // A still photo (lists, cards) loads one image and listens to nothing.
  if (!animate) {
    return (
      <View testID="photo-frame-0" style={[styles.well, box]}>
        <Image source={frames[0]} style={StyleSheet.absoluteFill} resizeMode="cover" />
      </View>
    );
  }
  return <MovingPhoto frames={frames} box={box} />;
}

/** The start and end photo, alternating; still under Reduce Motion or in the background. */
function MovingPhoto({ frames, box }: { frames: NonNullable<(typeof EXERCISE_IMAGES)[string]>; box: object }) {
  const [frame, setFrame] = useState<0 | 1>(0);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [active, setActive] = useState(AppState.currentState !== 'background');
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(v => live && setReduceMotion(v));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    const app = AppState.addEventListener('change', s => setActive(s !== 'background'));
    return () => {
      live = false;
      sub.remove();
      app.remove();
    };
  }, []);

  const moving = !reduceMotion && active;
  useEffect(() => {
    if (!moving) {
      setFrame(0);
      return;
    }
    const id = setInterval(() => setFrame(f => (f === 0 ? 1 : 0)), FRAME_MS);
    return () => clearInterval(id);
  }, [moving]);

  useEffect(() => {
    Animated.timing(fade, { toValue: frame, duration: FADE_MS, useNativeDriver: true }).start();
  }, [fade, frame]);

  return (
    <View testID={`photo-frame-${frame}`} style={[styles.well, box]}>
      <Image source={frames[0]} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <Animated.Image source={frames[1]} style={[StyleSheet.absoluteFill, { opacity: fade }]} resizeMode="cover" />
    </View>
  );
}

const styles = StyleSheet.create({
  well: { overflow: 'hidden', backgroundColor: '#FFFFFF' },
  center: { alignItems: 'center', justifyContent: 'center', backgroundColor: tokens.color.sch },
  web: { gap: 4 },
  webLabel: { color: tokens.color.onv, fontSize: tokens.font.size.sub, ...font(500) },
  initial: { color: tokens.color.onv, fontSize: tokens.font.size.target, ...font(700) },
});
