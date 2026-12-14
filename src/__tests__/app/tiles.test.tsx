import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { GROUPS, recencyOf, type GroupId, type GroupStatus } from '../../builder';
import { MuscleTiles } from '../../features/home/MuscleTiles';
import { tokens } from '../../theme/tokens';

const st = (sets: number, target: number, daysSince: number | null, behind = false): GroupStatus =>
  ({ lastWorked: null, daysSince, recency: recencyOf(daysSince), sets, target, behind });

const status = {
  ...Object.fromEntries(GROUPS.map(g => [g, st(12, 12, 2)])),
  quads: st(3, 8, 5, true), calves: st(0, 6, null), chest: st(6, 12, 0),
} as Record<GroupId, GroupStatus>;

const styleOf = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style);

test('tiles run furthest behind first, Calves last', async () => {
  await render(<MuscleTiles status={status} selected={null} onOpen={() => {}} />);
  const order = screen.queryAllByTestId(/^group-card-/).map(n => (n.props.testID as string).replace('group-card-', ''));
  expect(order).toEqual(['quads', 'chest', 'back', 'shoulders', 'arms', 'core', 'glutes', 'hamstrings', 'calves']);
});

test('a tile shows its name, count against target and note, on its state colour', async () => {
  await render(<MuscleTiles status={status} selected={null} onOpen={() => {}} />);
  const quads = within(screen.getByTestId('group-card-quads'));
  expect(quads.getByText('Quads')).toBeTruthy();
  expect(quads.getByText('3/8')).toBeTruthy();
  expect(quads.getByText('Behind · 5d')).toBeTruthy();
  expect(styleOf('group-card-quads').backgroundColor).toBe(tokens.color.restC);
  expect(styleOf('group-card-chest').backgroundColor).toBe(tokens.color.justC);
  expect(within(screen.getByTestId('group-card-calves')).getByText('Optional')).toBeTruthy();
  expect(styleOf('group-card-calves').backgroundColor).toBe(tokens.color.neverC);
});

test('every tile has the same corners, so the grid reads as one even block', async () => {
  await render(<MuscleTiles status={status} selected={null} onOpen={() => {}} />);
  for (const id of screen.queryAllByTestId(/^group-card-/).map(n => n.props.testID as string)) {
    const st = styleOf(id);
    expect(st.borderRadius).toBe(tokens.radius.tile);
    expect([st.borderTopLeftRadius, st.borderTopRightRadius, st.borderBottomLeftRadius, st.borderBottomRightRadius]).toEqual([undefined, undefined, undefined, undefined]);
  }
});

test('pressing a tile opens its group', async () => {
  const onOpen = jest.fn();
  await render(<MuscleTiles status={status} selected={null} onOpen={onOpen} />);
  await fireEvent.press(screen.getByTestId('group-card-chest'));
  expect(onOpen).toHaveBeenCalledWith('chest');
});

test('the selected tile has a 3 dp accent outline, offset 2', async () => {
  await render(<MuscleTiles status={status} selected="quads" onOpen={() => {}} />);
  expect(styleOf('group-card-quads')).toMatchObject({ outlineWidth: 3, outlineOffset: 2, outlineColor: tokens.color.on });
  expect(styleOf('group-card-chest').outlineWidth).toBeUndefined();
});

test('the bottom bar fills with sets against target and stops at full', async () => {
  await render(<MuscleTiles status={{ ...status, arms: st(15, 10, 2) }} selected={null} onOpen={() => {}} />);
  const bar = (g: GroupId) => StyleSheet.flatten(within(screen.getByTestId(`group-card-${g}`)).getByTestId('tile-bar').props.style).width;
  expect(bar('quads')).toBe('37.5%');
  expect(bar('arms')).toBe('100%');
  expect(bar('calves')).toBe('0%');
});
