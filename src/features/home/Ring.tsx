import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

/**
 * A progress ring that fills clockwise from 12 o'clock with round caps. `size` is its layout slot; the canvas is
 * 2 x (radius + stroke / 2), so a stroke wider than the slot (spec: 30 dp slot, radius 14, stroke 6) is not clipped.
 */
export function Ring({ size, radius, stroke, fraction, color, track }: {
  size: number; radius: number; stroke: number; fraction: number; color: string; track: string;
}) {
  const canvas = Math.max(size, 2 * (radius + stroke / 2));
  const overhang = (size - canvas) / 2;
  const c = 2 * Math.PI * radius;
  const f = Math.min(1, Math.max(0, fraction));
  const mid = canvas / 2;
  return (
    <View style={{ width: size, height: size }}>
      <Svg testID="ring" width={canvas} height={canvas} viewBox={`0 0 ${canvas} ${canvas}`} style={{ position: 'absolute', left: overhang, top: overhang }}>
        <Circle cx={mid} cy={mid} r={radius} fill="none" stroke={track} strokeWidth={stroke} />
        {f > 0 ? (
          <Circle
            cx={mid}
            cy={mid}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * f} ${c}`}
            transform={`rotate(-90 ${mid} ${mid})`}
          />
        ) : null}
      </Svg>
    </View>
  );
}
