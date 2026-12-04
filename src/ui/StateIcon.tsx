import { StyleSheet, View } from 'react-native';
import type { Recency } from '../builder';

const SIZE = 14;

/**
 * A tile's or legend chip's state mark, read like a charge level: just = empty ring (drained), recovering = half-filled
 * ring, rested = full dot (ready), never = dashed ring. All still: a moving mark read as a loading spinner.
 */
export function StateIcon({ recency, color, testID }: { recency: Recency; color: string; testID?: string }) {
  const id = testID ?? `icon-${recency}`;
  if (recency === 'rested') return <View testID={id} style={[styles.box, styles.round, { backgroundColor: color }]} />;
  if (recency === 'recovering') {
    return (
      <View testID={id} style={[styles.box, styles.round, styles.ring, styles.clip, { borderColor: color }]}>
        <View style={[styles.half, { backgroundColor: color }]} />
      </View>
    );
  }
  if (recency === 'just') return <View testID={id} style={[styles.box, styles.round, styles.ring, { borderColor: color }]} />;
  return <View testID={id} style={[styles.box, styles.round, styles.never, { borderColor: color }]} />;
}

const styles = StyleSheet.create({
  box: { width: SIZE, height: SIZE },
  round: { borderRadius: SIZE / 2 },
  ring: { borderWidth: 2 },
  clip: { overflow: 'hidden' },
  // Fills the lower half inside the ring, like a level half way up.
  half: { position: 'absolute', left: 0, right: 0, bottom: 0, height: SIZE / 2 - 2 },
  never: { borderWidth: 1.5, borderStyle: 'dashed', opacity: 0.7 },
});
