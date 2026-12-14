import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GROUP_LABEL, type GroupId, type GroupStatus, type Recency } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { setsText } from '../../ui/labels';
import { StateIcon } from '../../ui/StateIcon';
import { pct, tileNote, tileOrder } from './derive';

const TILE_COLOR: Record<Recency, { bg: string; on: string }> = {
  just: { bg: tokens.color.justC, on: tokens.color.onJustC },
  recovering: { bg: tokens.color.recovC, on: tokens.color.onRecovC },
  rested: { bg: tokens.color.restC, on: tokens.color.onRestC },
  never: { bg: tokens.color.neverC, on: tokens.color.onNeverC },
};

/** The 3 x 3 muscle tiles, furthest behind first and Calves last. Each opens its group. */
export function MuscleTiles({ status, selected, onOpen }: {
  status: Record<GroupId, GroupStatus>; selected: GroupId | null; onOpen(g: GroupId): void;
}) {
  const order = tileOrder(status);
  const rows = [order.slice(0, 3), order.slice(3, 6), order.slice(6, 9)];
  return (
    <View style={styles.grid}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map(g => <Tile key={g} group={g} s={status[g]} selected={selected === g} onOpen={onOpen} />)}
        </View>
      ))}
    </View>
  );
}

/**
 * One tile: the name on its own line, sets against target with the state mark, a short note, and a progress bar
 * along the bottom edge. Every line fits a third of a 360 dp screen in the mono face ("Hamstrings" and
 * "+0.5 over · 1d" are the longest), and every tile has the same corners so the grid reads as one even block.
 */
function Tile({ group, s, selected, onOpen }: {
  group: GroupId; s: GroupStatus; selected: boolean; onOpen(g: GroupId): void;
}) {
  const { bg, on } = TILE_COLOR[s.recency];
  const note = tileNote(group, s);
  const name = GROUP_LABEL[group];
  const fill = `${Math.min(1, pct(s)) * 100}%` as const;
  return (
    <Pressable
      testID={`group-card-${group}`}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${note}, ${setsText(s.sets)} of ${s.target} sets`}
      onPress={() => onOpen(group)}
      style={({ pressed }) => [styles.tile, { backgroundColor: bg }, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.name, { color: on }]} numberOfLines={1}>{name}</Text>
      <View style={styles.count}>
        <Text style={[styles.sets, { color: on }]} numberOfLines={1}>
          {setsText(s.sets)}
          <Text style={styles.target}>{`/${s.target}`}</Text>
        </Text>
        <StateIcon recency={s.recency} color={on} />
      </View>
      <Text style={[styles.note, { color: on }]} numberOfLines={1}>{note}</Text>
      <View style={styles.track}>
        <View testID="tile-bar" style={[styles.bar, { width: fill, backgroundColor: on }]} />
      </View>
    </Pressable>
  );
}

const PAD = 10;

const styles = StyleSheet.create({
  grid: { gap: tokens.space.sm },
  row: { flexDirection: 'row', gap: tokens.space.sm },
  // overflow hidden clips the bar to the rounded corners.
  tile: { flex: 1, borderRadius: tokens.radius.tile, paddingTop: PAD, paddingHorizontal: PAD, overflow: 'hidden' },
  selected: { outlineWidth: 3, outlineOffset: 2, outlineColor: tokens.color.on, outlineStyle: 'solid' },
  pressed: { opacity: 0.85 },
  name: { ...font(700), fontSize: 13 },
  count: { marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  sets: { flexShrink: 1, ...font(700), fontSize: 22, lineHeight: 26, letterSpacing: -0.8, fontVariant: ['tabular-nums'] },
  target: { ...font(500), fontSize: 13, letterSpacing: 0, opacity: 0.7 },
  note: { marginTop: 2, ...font(500), fontSize: 11, opacity: 0.85 },
  track: { height: 4, marginTop: 8, marginHorizontal: -PAD, backgroundColor: tokens.color.track },
  bar: { height: '100%' },
});
