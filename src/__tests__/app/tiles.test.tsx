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
  expect(quads.getByText('3')).toBeTruthy();
  expect(quads.getByText('/8')).toBeTruthy();
  expect(quads.getByText('↓ behind · 5 days ago')).toBeTruthy();
  expect(styleOf('group-card-quads').backgroundColor).toBe(tokens.color.restC);
  expect(styleOf('group-card-chest').backgroundColor).toBe(tokens.color.justC);
  expect(within(screen.getByTestId('group-card-calves')).getByText('Low priority')).toBeTruthy();
  expect(styleOf('group-card-calves').backgroundColor).toBe(tokens.color.neverC);
});

test('corner radii cycle by position: 28/28/28/10, 28, 10/28/28/28', async () => {
  await render(<MuscleTiles status={status} selected={null} onOpen={() => {}} />);
  expect(styleOf('group-card-quads')).toMatchObject({ borderTopLeftRadius: 28, borderBottomLeftRadius: 10 });
  expect(styleOf('group-card-chest')).toMatchObject({ borderTopLeftRadius: 28, borderBottomLeftRadius: 28 });
  expect(styleOf('group-card-back')).toMatchObject({ borderTopLeftRadius: 10, borderBottomLeftRadius: 28 });
});

test('pressing a tile opens its group', async () => {
  const onOpen = jest.fn();
  await render(<MuscleTiles status={status} selected={null} onOpen={onOpen} />);
  await fireEvent.press(screen.getByTestId('group-card-chest'));
  expect(onOpen).toHaveBeenCalledWith('chest');
});

test('the selected tile has a 3 dp accent outline, offset 2', async () => {
  await render(<MuscleTiles status={status} selected="quads" onOpen={() => {}} />);
  expect(styleOf('group-card-quads')).toMatchObject({ outlineWidth: 3, outlineOffset: 2, outlineColor: tokens.color.pri });
  expect(styleOf('group-card-chest').outlineWidth).toBeUndefined();
});

test('the progress ring is drawn on a canvas big enough for its 6 dp stroke (radius 14 + 3 = 17 from centre)', async () => {
  await render(<MuscleTiles status={status} selected={null} onOpen={() => {}} />);
  const ring = within(screen.getByTestId('group-card-quads')).getByTestId('ring');
  const width = ring.props.width ?? StyleSheet.flatten(ring.props.style)?.width;
  expect(Number(width)).toBeGreaterThanOrEqual(34);
});

test('inactive tiles (Home covered by another screen) do not spin', async () => {
  const s = { ...status, back: st(6, 12, 3) };
  await render(<MuscleTiles status={s} selected={null} onOpen={() => {}} active={false} />);
  expect(screen.getAllByTestId('icon-recovering').length).toBeGreaterThan(0);
  expect(screen.queryAllByTestId('spin')).toHaveLength(0);
});
