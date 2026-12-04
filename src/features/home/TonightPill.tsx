import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import type { Span } from '../../store/log';

/** After this long with no set, the session counts as over and its minutes stop at the last set. */
export const IDLE_MS = 20 * 60_000;

/**
 * Tonight's minutes from the sets logged today: first set to now while training, first to last set once idle.
 * Refreshed every 30 s while it runs.
 */
export function useSessionMinutes(span: Span | null): number {
  const [now, setNow] = useState(() => Date.now());
  const running = span !== null && now - span.last < IDLE_MS;
  useEffect(() => {
    setNow(Date.now());
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [span, running]);
  if (!span) return 0;
  return Math.max(0, Math.floor(((running ? now : span.last) - span.first) / 60_000));
}

/** "Tonight · Arms +1" over "9 sets · 4 min", with an accent chevron. Opens the group; inert when there is none. */
export function TonightPill({ group, extra, sets, span, onPress }: {
  group: GroupId | null; extra: number; sets: number; span: Span | null; onPress(g: GroupId): void;
}) {
  const minutes = useSessionMinutes(span);
  const title = group === null ? 'Tonight' : `Tonight · ${GROUP_LABEL[group]}${extra > 0 ? ` +${extra}` : ''}`;
  const line = `${sets} ${sets === 1 ? 'set' : 'sets'} · ${minutes} min`;
  return (
    <Pressable
      testID="tonight-pill"
      accessibilityRole={group === null ? undefined : 'button'}
      accessibilityLabel={`${title}, ${line}`}
      disabled={group === null}
      onPress={() => group !== null && onPress(group)}
      style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
    >
      <View>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.line}>{line}</Text>
      </View>
      {group === null ? null : (
        <View style={styles.go}>
          <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={tokens.color.onpri} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <Path d="M9 6l6 6-6 6" />
          </Svg>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 52, borderRadius: 28, backgroundColor: tokens.color.on, paddingLeft: 20, paddingRight: 10,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  pressed: { opacity: 0.9 },
  title: { color: tokens.color.bg, ...font(500), fontSize: 12 },
  line: { color: tokens.color.bg, ...font(700), fontSize: 20, fontVariant: ['tabular-nums'] },
  go: { width: 40, height: 40, borderRadius: 20, backgroundColor: tokens.color.pri, alignItems: 'center', justifyContent: 'center' },
});
