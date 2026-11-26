import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Linking } from 'react-native';
import { ExercisePhoto } from '../../features/photo/ExercisePhoto';

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const flush = () => act(async () => { await Promise.resolve(); });

test('alternates the start and end photo every 1.2 s', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<ExercisePhoto exerciseId="Barbell_Squat" size={96} group="quads" />);
  await flush();
  expect(screen.getByTestId('photo-frame-0')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(1200); });
  expect(screen.getByTestId('photo-frame-1')).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(1200); });
  expect(screen.getByTestId('photo-frame-0')).toBeTruthy();
});

test('stays on the start photo when reduce motion is on', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await render(<ExercisePhoto exerciseId="Barbell_Squat" size={96} group="quads" />);
  await flush();
  await act(async () => { jest.advanceTimersByTime(5000); });
  expect(screen.getByTestId('photo-frame-0')).toBeTruthy();
});

test('stays still when animate is false', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<ExercisePhoto exerciseId="Barbell_Squat" size={96} group="quads" animate={false} />);
  await flush();
  await act(async () => { jest.advanceTimersByTime(5000); });
  expect(screen.getByTestId('photo-frame-0')).toBeTruthy();
});

test('an exercise without photos shows the group placeholder', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<ExercisePhoto exerciseId="bird-dog" size={96} group="core" />);
  await flush();
  expect(screen.getByTestId('photo-placeholder')).toBeTruthy();
  expect(screen.getByText('C')).toBeTruthy();
});

test('with webLink, an exercise without photos opens an image search in the browser', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
  await render(<ExercisePhoto exerciseId="couch-stretch" size={96} webLink />);
  await flush();
  const link = screen.getByRole('link', { name: 'Search the web for Couch Stretch photos' });
  expect(screen.getByText('Web')).toBeTruthy();
  await fireEvent.press(link);
  expect(open).toHaveBeenCalledWith('https://www.google.com/search?tbm=isch&q=Couch%20Stretch%20exercise');
});

test('without webLink, the placeholder is not a link', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<ExercisePhoto exerciseId="couch-stretch" size={96} initial="C" />);
  await flush();
  expect(screen.queryByRole('link')).toBeNull();
  expect(screen.queryByText('Web')).toBeNull();
});

test('webLink is ignored when the exercise has photos', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await render(<ExercisePhoto exerciseId="Barbell_Squat" size={96} webLink />);
  await flush();
  expect(screen.getByTestId('photo-frame-0')).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
});
