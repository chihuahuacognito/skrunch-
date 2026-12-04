import { useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import type { Progress } from './progress';

const HEIGHT = 48;
const PAD = 5;

const fmt = (v: number, unit: Progress['unit']) => (unit === 'kg' ? `${v} kg` : unit === 'reps' ? `${v} reps` : `${v} min`);

/** "60 kg → 70 kg · best 72.5 kg" over a small still line of the same values. One point shows only the text. */
export function ProgressLine({ progress }: { progress: Progress }) {
  const [width, setWidth] = useState(0);
  const { points, unit } = progress;
  const values = points.map(p => p.value);
  const first = values[0];
  const last = values[values.length - 1];
  const best = Math.max(...values);
  const lo = Math.min(...values);
  const span = best - lo || 1;
  const x = (i: number) => PAD + (points.length === 1 ? 0 : (i / (points.length - 1)) * (width - 2 * PAD));
  const y = (v: number) => PAD + (1 - (v - lo) / span) * (HEIGHT - 2 * PAD);
  const summary = points.length === 1 ? fmt(last, unit) : `${fmt(first, unit)} → ${fmt(last, unit)}${best > last ? ` · best ${fmt(best, unit)}` : ''}`;
  return (
    <View testID="progress-line" style={styles.wrap} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <Text style={styles.summary}>{summary}</Text>
      {points.length > 1 && width > 0 ? (
        <Svg width={width} height={HEIGHT}>
          <Polyline
            points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
            fill="none" stroke={tokens.color.pri} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
          />
          <Circle cx={x(values.length - 1)} cy={y(last)} r={3.5} fill={tokens.color.pri} />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 4, paddingTop: 2, paddingBottom: 4 },
  summary: { color: tokens.color.on, fontSize: tokens.type.label, ...font(500), fontVariant: ['tabular-nums'] },
});
