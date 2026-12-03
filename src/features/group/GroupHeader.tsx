import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId, type GroupStatus } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { Bar, RECENCY_COLOR, RECENCY_LABEL } from '../../ui/Panel';
import { setsText } from '../../ui/labels';

export function workedText(s: GroupStatus): string {
  if (s.daysSince === null) return RECENCY_LABEL.never;
  const when = s.daysSince === 0 ? 'today' : s.daysSince === 1 ? 'yesterday' : `${s.daysSince} days ago`;
  return `${RECENCY_LABEL[s.recency]} · last worked ${when}`;
}

function BackButton({ onBack }: { onBack(): void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back to Home" onPress={onBack} style={styles.back}>
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={tokens.color.on} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M15 18l-6-6 6-6" />
      </Svg>
    </Pressable>
  );
}

/** Identity plus two stat tiles; collapses to a one-line mini header once the list is scrolled. */
export function GroupHeader({ group, status, tonight, enough, compact, onBack }: {
  group: GroupId; status: GroupStatus; tonight: number; enough: number; compact: boolean; onBack(): void;
}) {
  const week = `${setsText(status.sets)}/${status.target}`;
  const done = tonight >= enough;

  if (compact) {
    return (
      <View testID="group-header-mini" style={styles.mini}>
        <BackButton onBack={onBack} />
        <Text style={styles.miniName} numberOfLines={1}>{GROUP_LABEL[group]}</Text>
        <Text style={styles.miniText}>{'Week '}<Text style={styles.miniStrong}>{week}</Text></Text>
        <View style={styles.sep} />
        <Text style={[styles.miniText, done && { color: tokens.color.onokc }]}>{'Tonight '}<Text style={styles.miniStrong}>{`${tonight}/${enough}`}</Text></Text>
      </View>
    );
  }

  return (
    <View testID="group-header-full" style={styles.full}>
      <View style={styles.identity}>
        <BackButton onBack={onBack} />
        <View style={styles.titles}>
          <Text style={styles.name} numberOfLines={1}>{GROUP_LABEL[group]}</Text>
          <View style={styles.worked}>
            <View style={[styles.dot, { backgroundColor: RECENCY_COLOR[status.recency] }]} />
            <Text style={styles.workedText} numberOfLines={1}>{workedText(status)}</Text>
          </View>
        </View>
      </View>
      <View style={styles.tiles}>
        <View style={[styles.tile, { backgroundColor: tokens.color.sc }]}>
          <View style={styles.tileHead}>
            <Text style={[styles.tileLabel, { color: tokens.color.onv }]}>This week</Text>
            {status.behind ? <Text style={styles.behind}>Behind</Text> : null}
          </View>
          <Text style={[styles.big, { color: tokens.color.on }]}>
            {week}<Text style={[styles.unit, { color: tokens.color.onv }]}>{' sets'}</Text>
          </Text>
          <Bar fraction={status.target > 0 ? status.sets / status.target : 0} color={tokens.color.pri} height={4} />
        </View>
        <View style={[styles.tile, { backgroundColor: done ? tokens.color.okc : tokens.color.sc }]}>
          <Text style={[styles.tileLabel, { color: done ? tokens.color.onokc : tokens.color.onv }]}>{done ? 'Tonight · enough' : 'Tonight'}</Text>
          <Text style={[styles.big, { color: done ? tokens.color.onokc : tokens.color.on }]}>
            {`${tonight}`}<Text style={[styles.unit, { color: done ? tokens.color.onokc : tokens.color.onv }]}>{` / ~${enough} sets`}</Text>
          </Text>
          <Bar fraction={enough > 0 ? Math.min(1, tonight / enough) : 0} color={done ? tokens.color.onokc : tokens.color.pri} height={4} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  back: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  mini: {
    flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 56, paddingLeft: 8, paddingRight: 16,
    borderBottomWidth: 1, borderBottomColor: tokens.color.sch,
  },
  miniName: { flex: 1, color: tokens.color.on, fontSize: tokens.type.title, ...font(600) },
  miniText: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  miniStrong: { color: tokens.color.on, ...font(600) },
  sep: { width: 4, height: 4, borderRadius: 2, backgroundColor: tokens.color.olv, marginHorizontal: 6 },
  full: { gap: 12, paddingTop: 12, paddingBottom: 12, paddingLeft: 8, paddingRight: 16 },
  identity: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  titles: { flex: 1, gap: 2 },
  name: { color: tokens.color.on, fontSize: tokens.type.display, ...font(600) },
  worked: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  workedText: { flexShrink: 1, color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  tiles: { flexDirection: 'row', gap: 8, paddingLeft: 8 },
  tile: { flex: 1, borderRadius: tokens.radius.tile, paddingVertical: 10, paddingHorizontal: 12, gap: 6 },
  tileHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  tileLabel: { fontSize: tokens.type.label, ...font(500) },
  behind: {
    color: tokens.color.onerrc, backgroundColor: tokens.color.errc, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1,
    fontSize: tokens.type.label, ...font(600),
  },
  big: { fontSize: tokens.type.title, ...font(600), fontVariant: ['tabular-nums'] },
  unit: { fontSize: tokens.type.sub, ...font(400) },
});
