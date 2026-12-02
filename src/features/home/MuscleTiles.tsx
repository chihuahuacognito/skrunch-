import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { GROUP_LABEL, type GroupId, type GroupStatus, type Recency } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { setsText } from '../../ui/labels';
import { StateIcon } from '../../ui/StateIcon';
import { pct, tileNote, tileOrder } from './derive';
import { Ring } from './Ring';

const TILE_COLOR: Record<Recency, { bg: string; on: string }> = {
  just: { bg: tokens.color.justC, on: tokens.color.onJustC },
  recovering: { bg: tokens.color.recovC, on: tokens.color.onRecovC },
  rested: { bg: tokens.color.restC, on: tokens.color.onRestC },
  never: { bg: tokens.color.neverC, on: tokens.color.onNeverC },
};

// Corner radii cycle by position so the grid feels playful (Soft spec, Muscle tiles).
const BIG = 28, SMALL = 10;
const CORNERS: ViewStyle[] = [
  { borderTopLeftRadius: BIG, borderTopRightRadius: BIG, borderBottomRightRadius: BIG, borderBottomLeftRadius: SMALL },
  { borderTopLeftRadius: BIG, borderTopRightRadius: BIG, borderBottomRightRadius: BIG, borderBottomLeftRadius: BIG },
  { borderTopLeftRadius: SMALL, borderTopRightRadius: BIG, borderBottomRightRadius: BIG, borderBottomLeftRadius: BIG },
];

/** The 3 x 3 muscle tiles, furthest behind first and Calves last. Each opens its group. */
export function MuscleTiles({ status, selected, onOpen, active = true }: {
  status: Record<GroupId, GroupStatus>; selected: GroupId | null; onOpen(g: GroupId): void; active?: boolean;
}) {
  const order = tileOrder(status);
  const rows = [order.slice(0, 3), order.slice(3, 6), order.slice(6, 9)];
  return (
    <View style={styles.grid}>
      {rows.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((g, i) => <Tile key={g} group={g} s={status[g]} corners={CORNERS[i]} selected={selected === g} onOpen={onOpen} active={active} />)}
        </View>
      ))}
    </View>
  );
}

function Tile({ group, s, corners, selected, onOpen, active }: {
  group: GroupId; s: GroupStatus; corners: ViewStyle; selected: boolean; onOpen(g: GroupId): void; active: boolean;
}) {
  const { bg, on } = TILE_COLOR[s.recency];
  const note = tileNote(group, s);
  const name = GROUP_LABEL[group];
  return (
    <Pressable
      testID={`group-card-${group}`}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${note}, ${setsText(s.sets)} of ${s.target} sets`}
      onPress={() => onOpen(group)}
      style={({ pressed }) => [styles.tile, corners, { backgroundColor: bg }, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={styles.head}>
        <Text style={[styles.name, { color: on }]} numberOfLines={1}>{name}</Text>
        <StateIcon recency={s.recency} color={on} active={active} />
      </View>
      <View style={styles.count}>
        <Ring size={30} radius={14} stroke={6} fraction={pct(s)} color={on} track={tokens.color.track} />
        <Text style={[styles.sets, { color: on }]}>{setsText(s.sets)}</Text>
        <Text style={[styles.target, { color: on }]}>{`/${s.target}`}</Text>
      </View>
      <Text style={[styles.note, { color: on }]} numberOfLines={1}>{note}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  grid: { gap: tokens.space.sm },
  row: { flexDirection: 'row', gap: tokens.space.sm },
  tile: { flex: 1, minHeight: 84, paddingVertical: 9, paddingHorizontal: 12, gap: 4 },
  selected: { outlineWidth: 3, outlineOffset: 2, outlineColor: tokens.color.pri, outlineStyle: 'solid' },
  pressed: { opacity: 0.85 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4 },
  name: { flexShrink: 1, ...font(700), fontSize: 15 },
  count: { flexDirection: 'row', alignItems: 'center' },
  sets: { marginLeft: 6, ...font(800), fontSize: 19, fontVariant: ['tabular-nums'] },
  target: { ...font(600), fontSize: 13, opacity: 0.75, fontVariant: ['tabular-nums'] },
  note: { ...font(400), fontSize: 12, opacity: 0.85 },
});
