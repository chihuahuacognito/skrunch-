import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { GROUP_LABEL, type GroupId } from '../../builder';
import { font } from '../../theme/font';
import { tokens } from '../../theme/tokens';
import { ExercisePhoto } from '../photo/ExercisePhoto';

export type AddRow = { id: string; name: string; sub: string; added: boolean };

const CHECK = 'M5 12.5l4.5 4.5L19 7.5';
const PLUS = 'M12 5v14M5 12h14';
const PLAY = 'M7 4.5v15l13-7.5z';

/** Bottom sheet listing a group's exercises: tap the picture to watch the demo, tap the row to add or remove it. */
export function AddSheet({ visible, group, rows, onToggle, onWatch, onClose }: {
  visible: boolean; group: GroupId; rows: AddRow[]; onToggle(id: string): void; onWatch(id: string): void; onClose(): void;
}) {
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? rows.filter(r => r.name.toLowerCase().includes(q)) : rows;
  const label = GROUP_LABEL[group];
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityElementsHidden importantForAccessibility="no">
        <View />
      </Pressable>
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.head}>
          <View style={styles.headText}>
            <Text style={styles.title}>Add to {label}</Text>
            <Text style={styles.note}>Stays in {label} until you remove it</Text>
          </View>
          <Pressable testID="add-done" accessibilityRole="button" onPress={onClose} style={styles.done}>
            <Text style={styles.doneText}>Done</Text>
          </Pressable>
        </View>
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Search exercises"
          placeholderTextColor={tokens.color.onv}
          accessibilityLabel="Search exercises"
          autoCorrect={false}
        />
        {/* Virtualised: only the rows on screen are built, so the sheet slides in smoothly however long the list. */}
        <FlatList
          data={shown}
          keyExtractor={r => r.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={10}
          windowSize={7}
          renderItem={({ item: r }) => (
            <View style={[styles.row, r.added && styles.rowOn]}>
              <Pressable testID={`add-watch-${r.id}`} accessibilityRole="button" accessibilityLabel={`Watch ${r.name} demo`} onPress={() => onWatch(r.id)} style={styles.pic}>
                <ExercisePhoto exerciseId={r.id} size={52} group={group} initial={r.name[0]} animate={false} />
                <View style={styles.play}>
                  <Svg width={10} height={10} viewBox="0 0 24 24" fill={tokens.color.on}>
                    <Path d={PLAY} />
                  </Svg>
                </View>
              </Pressable>
              <Pressable
                testID={`add-toggle-${r.id}`}
                accessibilityRole="button"
                accessibilityLabel={`${r.added ? 'Remove' : 'Add'} ${r.name}`}
                accessibilityState={{ selected: r.added }}
                onPress={() => onToggle(r.id)}
                style={styles.toggle}
              >
                <View style={styles.rowText}>
                  <Text style={styles.name}>{r.name}</Text>
                  <Text style={styles.sub}>{r.sub}</Text>
                </View>
                <View style={[styles.icon, r.added && styles.iconOn]}>
                  <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={r.added ? tokens.color.onpri : tokens.color.pri} strokeWidth={r.added ? 2.8 : 2.4} strokeLinecap="round" strokeLinejoin="round">
                    <Path d={r.added ? CHECK : PLUS} />
                  </Svg>
                </View>
              </Pressable>
            </View>
          )}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: { height: '75%', backgroundColor: tokens.color.sch, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 8, paddingHorizontal: 16, paddingBottom: 20, gap: 12 },
  handle: { width: 32, height: 4, borderRadius: 2, backgroundColor: tokens.color.ol, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headText: { flex: 1, gap: 2 },
  title: { color: tokens.color.on, fontSize: tokens.type.title, ...font(600) },
  note: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  done: { minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: tokens.color.pri, alignItems: 'center', justifyContent: 'center' },
  doneText: { color: tokens.color.onpri, fontSize: tokens.type.body, ...font(600) },
  search: { minHeight: 48, borderRadius: 14, backgroundColor: tokens.color.schh, paddingHorizontal: 14, color: tokens.color.on, fontSize: tokens.type.body, ...font(400) },
  list: { gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 16, paddingLeft: 6 },
  rowOn: { backgroundColor: tokens.color.pric },
  pic: { width: 52, height: 52, borderRadius: 12, overflow: 'hidden', backgroundColor: tokens.color.sc, alignItems: 'center', justifyContent: 'center' },
  play: { position: 'absolute', right: 3, bottom: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: 'rgba(22,18,30,0.85)', alignItems: 'center', justifyContent: 'center' },
  toggle: { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8 },
  rowText: { flex: 1, gap: 2 },
  name: { color: tokens.color.on, fontSize: tokens.type.body, ...font(600) },
  sub: { color: tokens.color.onv, fontSize: tokens.type.sub, ...font(400) },
  icon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: tokens.color.ol },
  iconOn: { backgroundColor: tokens.color.pri, borderColor: tokens.color.pri },
});
