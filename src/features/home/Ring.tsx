import Svg, { Circle } from 'react-native-svg';

/** A progress ring that fills clockwise from 12 o'clock with round caps. */
export function Ring({ size, radius, stroke, fraction, color, track }: {
  size: number; radius: number; stroke: number; fraction: number; color: string; track: string;
}) {
  const c = 2 * Math.PI * radius;
  const f = Math.min(1, Math.max(0, fraction));
  const mid = size / 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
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
  );
}
