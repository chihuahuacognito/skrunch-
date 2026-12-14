import { fireEvent, render, screen } from '@testing-library/react-native';
import { processColor } from 'react-native';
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

test('the selected group is outlined in the text colour, 3 wide, solid', async () => {
  await render(<Figure side="front" status={status} selected="calves" onSelect={() => {}} />);
  const calf = screen.getByTestId('muscle-front-calves-0');
  expect(calf.props.stroke).toEqual(color(tokens.color.on));
  expect(calf.props.strokeWidth).toBe(3);
  expect(calf.props.strokeDasharray).toBeUndefined();
});

test('each state has its own flat fill; just trained adds a pale outline so it reads apart from recovering', async () => {
  const at = (g: GroupId, daysSince: number | null) => ({ ...status[g], recency: recencyOf(daysSince), daysSince, sets: 3 });
  const s = { ...status, chest: at('chest', 0), core: at('core', 3), quads: at('quads', 6), calves: at('calves', null) };
  await render(<Figure side="front" status={s} selected={null} onSelect={() => {}} />);
  const props = (g: string) => screen.getByTestId(`muscle-front-${g}-0`).props;
  expect(props('chest').fill).toEqual(color(tokens.color.figJust));
  expect(props('chest').stroke).toEqual(color(tokens.color.just));
  expect(props('core').fill).toEqual(color(tokens.color.figRecov));
  expect(props('quads').fill).toEqual(color(tokens.color.figRest));
  expect(props('calves').fill).toEqual(color(tokens.color.figNever));
  for (const g of ['core', 'quads', 'calves']) expect(props(g).strokeWidth).toBe(0);
});

// The figure never animates and has no filters: react-native-svg redraws the whole figure in software on Android
// for each frame of any animation inside it, which stalled scrolling and swipes on Home.
test('nothing on the figure animates', async () => {
  for (const side of ['front', 'back'] as const) {
    await render(<Figure side={side} status={status} selected={null} onSelect={() => {}} />);
    expect(screen.queryAllByTestId(/^(march|bounce|outline)-/)).toHaveLength(0);
  }
});
