import { fireEvent, render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { GROUPS, recencyOf, type GroupId, type GroupStatus } from '../../builder';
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

describe('animations', () => {
  const at = (g: GroupId, daysSince: number) => ({ ...status[g], recency: recencyOf(daysSince), daysSince, sets: 3 });
  const animated = { ...status, core: at('core', 3), back: at('back', 6), chest: at('chest', 0), calves: at('calves', 2) };
  afterEach(() => jest.mocked(useReducedMotion).mockReturnValue(false));

  test('recovering muscles march, ready muscles bounce, just trained and never trained stay still', async () => {
    await render(<Figure side="front" status={animated} selected={null} onSelect={() => {}} />);
    expect(screen.queryAllByTestId(/^march-front-core-/)).toHaveLength(3);
    expect(screen.queryAllByTestId(/^march-front-calves-/)).toHaveLength(2);
    expect(screen.queryAllByTestId(/^march-front-chest-/)).toHaveLength(0);
    expect(screen.queryByTestId('bounce-front-chest')).toBeNull();
    expect(screen.queryByTestId('bounce-front-quads')).toBeNull();
    await render(<Figure side="back" status={animated} selected={null} onSelect={() => {}} />);
    expect(screen.getByTestId('bounce-back-back')).toBeTruthy();
  });

  test('recovering calves march instead of the fixed 3 3 dash', async () => {
    await render(<Figure side="front" status={animated} selected={null} onSelect={() => {}} />);
    expect(screen.getByTestId('muscle-front-calves-0').props.strokeDasharray).toBeUndefined();
  });

  test('the selected muscle stops animating', async () => {
    await render(<Figure side="front" status={animated} selected="core" onSelect={() => {}} />);
    expect(screen.queryAllByTestId(/^march-front-core-/)).toHaveLength(0);
    await render(<Figure side="back" status={animated} selected="back" onSelect={() => {}} />);
    expect(screen.queryByTestId('bounce-back-back')).toBeNull();
  });

  test('reduce motion leaves every muscle still, with the recovering outline drawn static', async () => {
    jest.mocked(useReducedMotion).mockReturnValue(true);
    await render(<Figure side="front" status={animated} selected={null} onSelect={() => {}} />);
    expect(screen.queryAllByTestId(/^(march|bounce)-/)).toHaveLength(0);
    expect(screen.queryAllByTestId(/^outline-front-core-/)).toHaveLength(3);
  });
});

test('an inactive figure (Home covered by another screen) runs no animation', async () => {
  const s = { ...status, core: { ...status.core, recency: 'recovering' as const, daysSince: 3, sets: 3 }, back: { ...status.back, recency: 'rested' as const, daysSince: 6, sets: 3 } };
  await render(<Figure side="back" status={s} selected={null} onSelect={() => {}} active={false} />);
  expect(screen.queryAllByTestId(/^(march|bounce)-/)).toHaveLength(0);
  await render(<Figure side="front" status={s} selected={null} onSelect={() => {}} active={false} />);
  expect(screen.queryAllByTestId(/^(march|bounce)-/)).toHaveLength(0);
});
