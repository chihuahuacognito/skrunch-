import { fireEvent, render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
import { GROUPS, type GroupId, type GroupStatus } from '../../builder';
import { REGIONS } from '../../features/body/anatomy';
import { Figure } from '../../features/body/BodyFigure';
import { tokens } from '../../theme/tokens';

// react-native-svg hands colours to the native view as processed numbers.
const color = (c: string) => ({ type: 0, payload: processColor(c) });

const status = Object.fromEntries(GROUPS.map(g => [g, { lastWorked: null, daysSince: null, recency: 'never', sets: 0, target: 6, behind: false }])) as Record<GroupId, GroupStatus>;

test('each visible segment is its own tap target, drawn above every enlarged margin', async () => {
  await render(<Figure side="front" status={status} selected={null} onSelect={() => {}} />);
  // Tree order is paint order in SVG: later elements receive the tap.
  const front = screen.queryAllByTestId(/^(grow|hit)-front-/).map(n => n.props.testID as string);
  const lastGrow = Math.max(...front.map((id, i) => (id.startsWith('grow-') ? i : -1)));
  const firstHit = front.findIndex(id => id.startsWith('hit-'));
  expect(lastGrow).toBeGreaterThanOrEqual(0);
  expect(firstHit).toBeGreaterThan(lastGrow);
  expect(front.filter(id => id.startsWith('hit-'))).toHaveLength(REGIONS.filter(r => r.side === 'front').length);
});

test('the thin calves get an enlarged margin on both sides', async () => {
  for (const side of ['front', 'back'] as const) {
    await render(<Figure side={side} status={status} selected={null} onSelect={() => {}} />);
    expect(screen.queryAllByTestId(new RegExp(`^grow-${side}-calves-`)).length).toBeGreaterThan(0);
  }
});

test('tapping the visible front shoulder selects Shoulders', async () => {
  const onSelect = jest.fn();
  await render(<Figure side="front" status={status} selected={null} onSelect={onSelect} />);
  await fireEvent.press(screen.getByTestId('hit-front-shoulders-0'));
  expect(onSelect).toHaveBeenCalledWith('shoulders');
});

test('the selected group is outlined in the accent, 3.5 wide, solid', async () => {
  await render(<Figure side="front" status={status} selected="calves" onSelect={() => {}} />);
  const calf = screen.getByTestId('muscle-front-calves-0');
  expect(calf.props.stroke).toEqual(color(tokens.color.pri));
  expect(calf.props.strokeWidth).toBe(3.5);
  expect(calf.props.strokeDasharray).toBeUndefined();
  const chest = screen.getByTestId('muscle-front-chest-0');
  expect(chest.props.strokeWidth).toBe(1.6);
});

test('fill is the state colour at the volume opacity; calves are dashed', async () => {
  const s = { ...status, chest: { ...status.chest, recency: 'just' as const, daysSince: 0, sets: 6, target: 12 } };
  await render(<Figure side="front" status={s} selected={null} onSelect={() => {}} />);
  const chest = screen.getByTestId('muscle-front-chest-0');
  expect(chest.props.fill).toEqual(color(tokens.color.just));
  expect(chest.props.fillOpacity).toBeCloseTo(0.57);
  expect(screen.getByTestId('muscle-front-core-0').props.fillOpacity).toBe(0.08);
  expect(String(screen.getByTestId('muscle-front-calves-0').props.strokeDasharray)).toMatch(/^3\D+3$/);
});
