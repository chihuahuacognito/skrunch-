import { fireEvent, render, screen } from '@testing-library/react-native';
import type { GroupStatus } from '../../builder';
import { GroupHeader } from '../../features/group/GroupHeader';
import { RestRow } from '../../features/group/RestRow';

const status = (over: Partial<GroupStatus> = {}): GroupStatus =>
  ({ recency: 'rested', daysSince: 6, sets: 5, target: 12, behind: false, ...over }) as GroupStatus;

test('full header shows week and tonight tiles; Behind only when behind', async () => {
  const { rerender } = await render(<GroupHeader group="quads" status={status()} tonight={3} enough={8} compact={false} onBack={() => {}} />);
  expect(screen.getByTestId('group-header-full')).toBeTruthy();
  expect(screen.getByText('Quads')).toBeTruthy();
  expect(screen.getByText('This week')).toBeTruthy();
  expect(screen.getByText('Tonight')).toBeTruthy();
  expect(screen.getByText(/Rested · last worked 6 days ago/)).toBeTruthy();
  expect(screen.queryByText('Behind')).toBeNull();
  await rerender(<GroupHeader group="quads" status={status({ behind: true })} tonight={3} enough={8} compact={false} onBack={() => {}} />);
  expect(screen.getByText('Behind')).toBeTruthy();
});

test('tonight tile reads Tonight · enough at 8', async () => {
  await render(<GroupHeader group="quads" status={status()} tonight={8} enough={8} compact={false} onBack={() => {}} />);
  expect(screen.getByText('Tonight · enough')).toBeTruthy();
});

test('compact renders the mini row only', async () => {
  const onBack = jest.fn();
  await render(<GroupHeader group="quads" status={status()} tonight={3} enough={8} compact onBack={onBack} />);
  expect(screen.getByTestId('group-header-mini')).toBeTruthy();
  expect(screen.queryByTestId('group-header-full')).toBeNull();
  expect(screen.getByText(/Week/)).toBeTruthy();
  expect(screen.getByText(/3\/8/)).toBeTruthy();
  await fireEvent.press(screen.getByLabelText('Back to Home'));
  expect(onBack).toHaveBeenCalled();
});

test('rest row shows the clock and +15 s / Skip call back', async () => {
  const onPlus = jest.fn();
  const onSkip = jest.fn();
  const rest = { exerciseId: 'x', set: 2, of: 3, seconds: 90, endsAt: Date.now() + 90_000 } as never;
  await render(<RestRow rest={rest} name="Squat" onPlus={onPlus} onSkip={onSkip} />);
  expect(screen.getByTestId('rest-panel')).toBeTruthy();
  expect(screen.getByText('Squat · set 2 of 3')).toBeTruthy();
  expect(screen.getByText(/^\d+:\d\d$/)).toBeTruthy();
  await fireEvent.press(screen.getByText('+15 s'));
  await fireEvent.press(screen.getByText('Skip'));
  expect(onPlus).toHaveBeenCalled();
  expect(onSkip).toHaveBeenCalled();
});
