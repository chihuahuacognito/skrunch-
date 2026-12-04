import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';

/** Minutes since the first set tonight, refreshed every 30 s. */
export function useMinutesSince(since: number | null): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (since === null) return;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [since]);
  return since === null ? 0 : Math.max(0, Math.floor((now - since) / 60_000));
}

/** "Tonight · Arms +1" over "9 sets · 4 min", with an accent chevron. Opens the group; inert when there is none. */
export function TonightPill({ group, extra, sets, firstSetAt, onPress }: {
  group: GroupId | null; extra: number; sets: number; firstSetAt: number | null; onPress(g: GroupId): void;
}) {
  const minutes = useMinutesSince(firstSetAt);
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
