import { fireEvent, render, screen } from '@testing-library/react-native';
import { AddSheet } from '../../features/group/AddSheet';
import { DetailSheet } from '../../features/exercise/DetailSheet';
import { LIBRARY } from '../../ui/library';

const rows = [
  { id: 'a', name: 'Barbell Squat', sub: 'Quads · Compound', added: true },
  { id: 'b', name: 'Leg Extension', sub: 'Quads · Isolation', added: false },
];

async function setup() {
  const p = { onToggle: jest.fn(), onWatch: jest.fn(), onClose: jest.fn() };
  await render(<AddSheet visible group="quads" rows={rows} {...p} />);
  return p;
}

test('search filters rows', async () => {
  await setup();
  expect(screen.getByText('Add to Quads')).toBeTruthy();
  expect(screen.getByText('Stays in Quads until you remove it')).toBeTruthy();
  await fireEvent.changeText(screen.getByPlaceholderText('Search exercises'), 'LEG ext');
  expect(screen.queryByTestId('add-toggle-a')).toBeNull();
  expect(screen.getByTestId('add-toggle-b')).toBeTruthy();
});

test('row tap toggles, picture tap watches', async () => {
  const p = await setup();
  expect(screen.getByTestId('add-toggle-a').props.accessibilityState.selected).toBe(true);
  expect(screen.getByTestId('add-toggle-b').props.accessibilityState.selected).toBe(false);
  await fireEvent.press(screen.getByTestId('add-toggle-b'));
  expect(p.onToggle).toHaveBeenCalledWith('b');
  await fireEvent.press(screen.getByTestId('add-watch-a'));
  expect(p.onWatch).toHaveBeenCalledWith('a');
  expect(p.onToggle).toHaveBeenCalledTimes(1);
});

test('Done closes', async () => {
  const p = await setup();
  await fireEvent.press(screen.getByText('Done'));
  expect(p.onClose).toHaveBeenCalledTimes(1);
});

test("DetailSheet shows Add to Quads and calls it; kind in shows In tonight's list", async () => {
  const exercise = LIBRARY[0];
  const base = { exercise, group: 'quads' as const, history: { sessions: [] } as never, feedback: undefined, onFeedback: jest.fn(), onClose: jest.fn() };
  const onPress = jest.fn();
  const { rerender } = await render(<DetailSheet {...base} action={{ kind: 'add', label: 'Add to Quads', onPress }} />);
  expect(screen.getByText('Add to Quads')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('detail-add'));
  expect(onPress).toHaveBeenCalledTimes(1);
  await rerender(<DetailSheet {...base} action={{ kind: 'in' }} />);
  expect(screen.getByText("In tonight's list")).toBeTruthy();
  expect(screen.queryByTestId('detail-add')).toBeNull();
});
