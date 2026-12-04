import { fireEvent, render, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import type { LoggedSet, Target } from '../../builder';
import { LineupCard } from '../../features/group/LineupCard';

const target: Target = { sets: 3, reps: 6, weight: 60, minutes: null, needsWeight: false } as Target;
const set = (): LoggedSet => ({ reps: 6, weight: 60, seconds: null }) as LoggedSet;

async function setup(done: LoggedSet[] = []) {
  const p = { onSet: jest.fn(), onHold: jest.fn(), onEdit: jest.fn(), onMarkAll: jest.fn(), onRemove: jest.fn(), onUndo: jest.fn(), onWatch: jest.fn() };
  await render(<LineupCard exerciseId="Barbell_Squat" name="Squat" group="quads" target={target} done={done} last="Last: 9 days ago" {...p} />);
  return p;
}

test('every set button logs the next set; holding a done set asks to change it', async () => {
  const p = await setup([set()]);
  expect(screen.getByText('Set 2')).toBeTruthy();
  for (const i of [0, 1, 2]) await fireEvent.press(screen.getByTestId(`set-Barbell_Squat-${i}`));
  expect(p.onSet).toHaveBeenCalledTimes(3);
  expect(p.onSet).toHaveBeenCalledWith('Barbell_Squat');
  await fireEvent(screen.getByTestId('set-Barbell_Squat-0'), 'longPress');
  expect(p.onHold).toHaveBeenCalledWith('Barbell_Squat', 0);
});

test('done sets show a check', async () => {
  await setup([set()]);
  expect(screen.getByTestId('set-check-Barbell_Squat-0')).toBeTruthy();
  expect(screen.queryByTestId('set-check-Barbell_Squat-1')).toBeNull();
});

test('the menu offers edit, mark all and remove and calls each', async () => {
  const p = await setup();
  expect(screen.queryByText('Mark all sets done')).toBeNull();
  for (const [id, fn, label] of [
    ['edit', p.onEdit, 'Change weight, reps, sets or rest'], ['all', p.onMarkAll, 'Mark all sets done'], ['remove', p.onRemove, 'Remove from Quads'],
  ] as const) {
    await fireEvent.press(screen.getByTestId('menu-Barbell_Squat'));
    expect(screen.getByText(label)).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`menu-${id}-Barbell_Squat`));
    expect(fn).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('menu-edit-Barbell_Squat')).toBeNull();
  }
});

test('the target button calls onEdit', async () => {
  const p = await setup();
  await fireEvent.press(screen.getByTestId('target-Barbell_Squat'));
  expect(p.onEdit).toHaveBeenCalled();
});

test('a complete card collapses to one row with Undo', async () => {
  const p = await setup([set(), set(), set()]);
  expect(screen.getByText('3 × 6 @ 60 kg')).toBeTruthy();
  expect(screen.queryByTestId('set-Barbell_Squat-0')).toBeNull();
  await fireEvent.press(screen.getByTestId('undo-Barbell_Squat'));
  expect(p.onUndo).toHaveBeenCalled();
  await fireEvent.press(screen.getByTestId('open-Barbell_Squat'));
  expect(screen.getByTestId('set-Barbell_Squat-0')).toBeTruthy();
});

test('the picture calls onWatch', async () => {
  const p = await setup();
  await fireEvent.press(screen.getByTestId('watch-Barbell_Squat'));
  expect(p.onWatch).toHaveBeenCalled();
});

test('an open menu sits in flow so its items stay tappable above a sibling card', async () => {
  const onRemove = jest.fn();
  const base = { name: 'Squat', group: 'quads' as const, target, done: [] as LoggedSet[], last: '', onSet: jest.fn(), onHold: jest.fn(), onEdit: jest.fn(), onMarkAll: jest.fn(), onUndo: jest.fn(), onWatch: jest.fn() };
  await render(
    <View>
      <LineupCard exerciseId="A" {...base} onRemove={onRemove} />
      <LineupCard exerciseId="B" {...base} onRemove={jest.fn()} />
    </View>,
  );
  await fireEvent.press(screen.getByTestId('menu-A'));
  await fireEvent.press(screen.getByTestId('menu-remove-A'));
  expect(onRemove).toHaveBeenCalledTimes(1);
});
