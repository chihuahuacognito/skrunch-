import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { Toast } from '../../ui/Toast';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('toast hides after 5 s; Undo calls onAction', async () => {
  const onHide = jest.fn();
  const onAction = jest.fn();
  await render(<Toast text="Removed Squat from Quads" actionLabel="Undo" onAction={onAction} onHide={onHide} />);
  expect(screen.getByText('Removed Squat from Quads')).toBeTruthy();
  await fireEvent.press(screen.getByTestId('toast-action'));
  expect(onAction).toHaveBeenCalledTimes(1);
  await act(async () => { jest.advanceTimersByTime(4999); });
  expect(onHide).not.toHaveBeenCalled();
  await act(async () => { jest.advanceTimersByTime(1); });
  expect(onHide).toHaveBeenCalledTimes(1);
});

test('without an action there is no button', async () => {
  await render(<Toast text="Saved" onHide={jest.fn()} />);
  expect(screen.queryByTestId('toast-action')).toBeNull();
});
