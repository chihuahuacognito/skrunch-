import { act, render, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { groupCandidates, roleWhenAdded, targetFor, type Target } from '../../builder';
import { TonightProvider } from '../../features/tonight/TonightProvider';
import { useTonight, type TonightApi } from '../../features/tonight/useTonight';
import { DbProvider } from '../../store/DbContext';
import { loadHistory, saveSession } from '../../store/history';
import { addToLineup as storeAdd, loadLineups, seedLineup } from '../../store/lineups';
import { migrate } from '../../store/schema';
import type { SqlDb } from '../../store/sql';
import { nodeDb } from '../../store/test-utils/nodeDb';
import { loadTonight, saveTonight } from '../../store/tonight';
import { emptyTonight } from '../../tonight';
import { LIBRARY } from '../../ui/library';

jest.mock('../../haptics', () => ({ tick: jest.fn(), impact: jest.fn() }));

const SQUAT = LIBRARY.find(e => e.id === 'Barbell_Squat')!;
const LUNGES = LIBRARY.find(e => e.id === 'Dumbbell_Lunges')!;
const squatTarget: Target = { ...targetFor(SQUAT, 'main', { sessions: [], feedback: {} }, '2026-11-25'), weight: 60, needsWeight: false };
const mocked = Notifications as jest.Mocked<typeof Notifications>;

let db: SqlDb;
let api: TonightApi;
function Probe() {
  api = useTonight();
  return null;
}
async function mount() {
  const utils = await render(<DbProvider db={db}><TonightProvider><Probe /></TonightProvider></DbProvider>);
  await waitFor(() => expect(api.ready).toBe(true));
  return utils;
}
const tonightSets = async (id: string) =>
  (await loadHistory(db)).sessions.filter(s => s.date === '2026-11-25').flatMap(s => s.exercises).find(x => x.exerciseId === id)?.sets ?? [];

beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 25, 19, 0) });
  db = nodeDb();
  await migrate(db);
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

test('logNext writes a set and starts a 120 s rest; each tap logs the next set', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  expect(await tonightSets('Barbell_Squat')).toEqual([{ weight: 60, reps: 5, seconds: null }]);
  expect(api.doneSets('Barbell_Squat')).toHaveLength(1);
  expect(api.state.rest).toMatchObject({ exerciseId: 'Barbell_Squat', set: 1, of: 3, seconds: 120 });
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  expect(await tonightSets('Barbell_Squat')).toHaveLength(2);
  await waitFor(() => expect(api.span).not.toBeNull());
  expect((await loadTonight(db, '2026-11-25')).rest).toMatchObject({ exerciseId: 'Barbell_Squat' });
});

test('the last dot still rests; complete fills the remaining sets without a rest', async () => {
  await mount();
  for (const i of [0, 1, 2]) await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  expect(api.doneSets('Barbell_Squat')).toHaveLength(3);
  expect(api.state.rest).toMatchObject({ set: 3, of: 3 });
  await act(async () => api.restSkip());
  const lunges = { ...squatTarget, restSeconds: 90 };
  await act(() => api.logNext('Dumbbell_Lunges', lunges, false));
  await act(async () => api.restSkip());
  await act(() => api.complete('Dumbbell_Lunges', lunges, false));
  expect(await tonightSets('Dumbbell_Lunges')).toHaveLength(3);
  expect(api.state.rest).toBeNull();
});

test('the rest ends on its own at endsAt', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(async () => { jest.advanceTimersByTime(120_000); });
  expect(api.state.rest).toBeNull();
});

test('the rest shows a notification and +15 s moves it', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await waitFor(() => expect(mocked.scheduleNotificationAsync).toHaveBeenCalled());
  await act(async () => api.restPlus(15));
  expect(api.state.rest?.seconds).toBe(135);
});

test('notification Complete set after a reload logs the next set once, and nothing once the exercise is complete', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  const state = api.state;
  // Android killed the app; it reopens from the notification's Complete set action.
  const response = { actionIdentifier: 'complete', notification: { date: 1, request: { identifier: 'rest-live' } } };
  mocked.getLastNotificationResponseAsync.mockResolvedValueOnce(response as unknown as Notifications.NotificationResponse);
  await saveTonight(db, state);
  await mount();
  await waitFor(async () => expect(await tonightSets('Barbell_Squat')).toHaveLength(2));
  expect(api.state.rest).toMatchObject({ set: 2 });
  // Set 3 by hand, then a late Complete set does nothing.
  await act(() => api.logNext('Barbell_Squat', api.targetOf('Barbell_Squat'), false));
  const listener = mocked.addNotificationResponseReceivedListener.mock.calls.at(-1)![0];
  await act(async () => listener({ ...response, notification: { date: 2, request: { identifier: 'rest-live' } } } as unknown as Notifications.NotificationResponse));
  await act(async () => { await Promise.resolve(); });
  expect(await tonightSets('Barbell_Squat')).toHaveLength(3);
});

test('undo removes tonight sets and ends that exercise rest', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(() => api.undo('Barbell_Squat'));
  expect(await tonightSets('Barbell_Squat')).toEqual([]);
  expect(api.doneSets('Barbell_Squat')).toEqual([]);
  expect(api.state.rest).toBeNull();
});

test('three fast taps log three sets in order', async () => {
  await mount();
  await act(async () => {
    void api.logNext('Barbell_Squat', squatTarget, false);
    void api.logNext('Barbell_Squat', squatTarget, false);
    void api.logNext('Barbell_Squat', squatTarget, false);
    void api.logNext('Barbell_Squat', squatTarget, false); // one past the plan: ignored
  });
  expect(api.doneSets('Barbell_Squat')).toHaveLength(3);
  await waitFor(async () => expect(await tonightSets('Barbell_Squat')).toHaveLength(3));
});

test('editSet corrects one logged set and keeps the others', async () => {
  await mount();
  for (const _ of [0, 1, 2]) await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(() => api.editSet('Barbell_Squat', 2, { weight: 60, reps: 3, seconds: null }, squatTarget, false));
  expect((await tonightSets('Barbell_Squat')).map(x => x.reps)).toEqual([5, 5, 3]);
});

test('setPlan changes tonight weight and keeps a new set count and rest for next time', async () => {
  await mount();
  await act(() => api.setPlan('Barbell_Squat', { weight: 70, reps: 6, minutes: null }, { sets: 4, restSeconds: 150 }));
  expect(api.targetOf('Barbell_Squat')).toMatchObject({ weight: 70, reps: 6, sets: 4, restSeconds: 150, needsWeight: false });
  await mount();
  expect(api.targetOf('Barbell_Squat')).toMatchObject({ weight: 70, sets: 4, restSeconds: 150 });
});

test('adding 30 s to one rest keeps the longer rest for the exercise', async () => {
  await mount();
  await act(() => api.setPlan('Barbell_Squat', { weight: 60, reps: null, minutes: null }, {}));
  await act(() => api.logNext('Barbell_Squat', api.targetOf('Barbell_Squat'), false));
  await act(async () => api.restPlus(15));
  expect(api.targetOf('Barbell_Squat').restSeconds).toBe(120);
  await act(async () => api.restPlus(15));
  expect(api.targetOf('Barbell_Squat').restSeconds).toBe(150);
});

test('targets ignore tonight sets, so the target does not move mid-session', async () => {
  await saveSession(db, { date: '2026-11-20', focus: 'free', intervals: false, exercises: [
    { exerciseId: 'Barbell_Squat', targetMin: 6, targetMax: 8, chip: null, plannedSets: 3, sets: [1, 2, 3].map(() => ({ weight: 60, reps: 6, seconds: null })) },
  ] });
  await mount();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  expect(api.lineupOf('quads')?.[0]).toEqual({ exerciseId: 'Barbell_Squat', role: 'main' });
  const before = api.targetOf('Barbell_Squat');
  expect(before).toMatchObject({ reps: 7, weight: 60 });
  await act(() => api.logNext('Barbell_Squat', before, false));
  await act(() => api.editSet('Barbell_Squat', 0, { weight: 60, reps: 8, seconds: null }, before, false));
  expect(api.targetOf('Barbell_Squat')).toEqual(before);
});

test('a first-time lift takes tonight weight once the first set sets one', async () => {
  await mount();
  expect(api.targetOf('Barbell_Squat')).toMatchObject({ weight: null, needsWeight: true });
  await act(() => api.logNext('Barbell_Squat', { ...squatTarget, weight: 40 }, false));
  expect(api.targetOf('Barbell_Squat')).toMatchObject({ weight: 40, reps: 5, needsWeight: false }); // in no list: its natural role, main
});

test('a day rollover reloads an empty tonight state', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(async () => {
    jest.setSystemTime(new Date(2026, 10, 26, 4, 1));
    jest.advanceTimersByTime(60_000);
  });
  await waitFor(() => expect(api.today).toBe('2026-11-26'));
  await waitFor(() => expect(api.state).toEqual(emptyTonight('2026-11-26')));
  expect(api.doneSets('Barbell_Squat')).toEqual([]);
});

test('openGroup seeds the list once; a later open after logging keeps it', async () => {
  await mount();
  expect(api.lineupOf('quads')).toBeNull();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  const first = api.lineupOf('quads');
  expect(first!.length).toBeGreaterThan(0);
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(async () => { api.openGroup('quads'); });
  await act(() => api.addToLineup('glutes', 'Barbell_Squat')); // a later write, to wait for the queue
  expect(api.lineupOf('quads')).toEqual(first);
  expect((await loadLineups(db)).quads).toEqual(first);
  expect(api.state.opened).toEqual(['quads']);
  expect(api.state.lastGroup).toBe('quads');
});

test('add appends with the right role; double add keeps one row', async () => {
  await seedLineup(db, 'quads', []);
  await mount();
  expect(api.lineupOf('quads')).toEqual([]);
  await act(async () => { await Promise.all([api.addToLineup('quads', 'Barbell_Squat'), api.addToLineup('quads', 'Barbell_Squat')]); });
  await act(() => api.addToLineup('quads', 'Dumbbell_Lunges'));
  expect(roleWhenAdded(SQUAT, 'quads', false)).toBe('main');
  expect(roleWhenAdded(LUNGES, 'quads', true)).toBe('accessory');
  const want = [{ exerciseId: 'Barbell_Squat', role: 'main' }, { exerciseId: 'Dumbbell_Lunges', role: 'accessory' }];
  expect(api.lineupOf('quads')).toEqual(want);
  expect((await loadLineups(db)).quads).toEqual(want);
});

test('remove then restore returns the original order', async () => {
  await mount();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  const original = api.lineupOf('quads')!;
  expect(original.length).toBeGreaterThan(2);
  const id = original[1].exerciseId;
  let removed: Awaited<ReturnType<TonightApi['removeFromLineup']>> = null;
  await act(async () => { removed = await api.removeFromLineup('quads', id); });
  expect(removed).toEqual({ pick: original[1], position: 1 });
  expect(api.lineupOf('quads')).toEqual(original.filter(p => p.exerciseId !== id));
  await act(() => api.restoreToLineup('quads', removed!.pick, removed!.position));
  expect(api.lineupOf('quads')).toEqual(original);
  expect((await loadLineups(db)).quads).toEqual(original);
});

test('an emptied group is not re-seeded on the next open or after a reload', async () => {
  await mount();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  for (const p of api.lineupOf('quads')!) await act(async () => { await api.removeFromLineup('quads', p.exerciseId); });
  expect(api.lineupOf('quads')).toEqual([]);
  await act(async () => { api.openGroup('quads'); });
  await act(() => api.addToLineup('glutes', 'Barbell_Squat')); // a later write, to wait for the queue
  expect(api.lineupOf('quads')).toEqual([]);
  await mount();
  expect(api.lineupOf('quads')).toEqual([]);
  await act(async () => { api.openGroup('quads'); });
  await act(() => api.addToLineup('glutes', 'Dumbbell_Lunges'));
  expect(api.lineupOf('quads')).toEqual([]);
  expect((await loadLineups(db)).quads).toEqual([]);
});

test('Never removes the exercise from every list', async () => {
  await mount();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  await act(() => api.addToLineup('quads', 'Barbell_Squat'));
  await act(() => api.addToLineup('glutes', 'Barbell_Squat'));
  expect(api.lineupOf('quads')!.some(p => p.exerciseId === 'Barbell_Squat')).toBe(true);
  expect(api.lineupOf('glutes')!.some(p => p.exerciseId === 'Barbell_Squat')).toBe(true);
  await act(() => api.setFeedback('Barbell_Squat', 'never'));
  expect(api.lineupOf('quads')!.some(p => p.exerciseId === 'Barbell_Squat')).toBe(false);
  expect(api.lineupOf('glutes')!.some(p => p.exerciseId === 'Barbell_Squat')).toBe(false);
  const stored = await loadLineups(db);
  expect(Object.values(stored).flat().some(p => p!.exerciseId === 'Barbell_Squat')).toBe(false);
});

test('roleOf of a removed exercise falls back to its natural role, so its target is unchanged', async () => {
  await saveSession(db, { date: '2026-11-20', focus: 'free', intervals: false, exercises: [
    { exerciseId: 'Barbell_Squat', targetMin: 6, targetMax: 8, chip: null, plannedSets: 3, sets: [1, 2, 3].map(() => ({ weight: 60, reps: 6, seconds: null })) },
  ] });
  await mount();
  await act(async () => { api.openGroup('quads'); });
  await waitFor(() => expect(api.lineupOf('quads')).not.toBeNull());
  expect(api.lineupOf('quads')![0]).toEqual({ exerciseId: 'Barbell_Squat', role: 'main' });
  const before = api.targetOf('Barbell_Squat');
  await act(async () => { await api.removeFromLineup('quads', 'Barbell_Squat'); });
  expect(api.lineupOf('quads')!.some(p => p.exerciseId === 'Barbell_Squat')).toBe(false);
  expect(api.targetOf('Barbell_Squat')).toEqual(before);
});

test('a list row whose id is not in the library does not throw', async () => {
  await seedLineup(db, 'quads', []);
  await storeAdd(db, 'quads', { exerciseId: 'Renamed_Long_Ago', role: 'main' });
  await mount();
  expect(api.lineupOf('quads')).toEqual([{ exerciseId: 'Renamed_Long_Ago', role: 'main' }]);
  expect(api.roleOf('Renamed_Long_Ago')).toBe('accessory');
  expect(() => api.targetOf('Barbell_Squat')).not.toThrow();
  await act(async () => { api.openGroup('quads'); });
  await act(() => api.addToLineup('quads', 'Dumbbell_Lunges'));
  expect(api.lineupOf('quads')!.map(p => p.exerciseId)).toEqual(['Renamed_Long_Ago', 'Dumbbell_Lunges']);
  expect((await loadLineups(db)).quads!.map(p => p.exerciseId)).toEqual(['Renamed_Long_Ago', 'Dumbbell_Lunges']);
});

test('candidatesFor lists the group candidates', async () => {
  await mount();
  expect(api.candidatesFor('quads')).toEqual(groupCandidates(api.input, 'quads'));
  expect(api.candidatesFor('quads').length).toBeGreaterThan(0);
});

test('Complete set after "Rest over" (the rest already ended) still logs the next set', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(async () => { jest.advanceTimersByTime(121_000); });
  expect(api.state.rest).toBeNull();
  const listener = mocked.addNotificationResponseReceivedListener.mock.calls.at(-1)![0];
  await act(async () => listener({ actionIdentifier: 'complete', notification: { date: 3, request: { identifier: 'rest-end' } } } as unknown as Notifications.NotificationResponse));
  await act(async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); });
  expect(await tonightSets('Barbell_Squat')).toHaveLength(2);
});

test('after a kill with a past endsAt, the rest end firing first does not drop the Complete set', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  const state = api.state;
  await saveTonight(db, { ...state, rest: { ...state.rest!, endsAt: Date.now() - 1000 } });
  await mount();
  await act(async () => { jest.advanceTimersByTime(10); });
  expect(api.state.rest).toBeNull();
  const listener = mocked.addNotificationResponseReceivedListener.mock.calls.at(-1)![0];
  await act(async () => listener({ actionIdentifier: 'complete', notification: { date: 4, request: { identifier: 'rest-end' } } } as unknown as Notifications.NotificationResponse));
  await act(async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); });
  expect(await tonightSets('Barbell_Squat')).toHaveLength(2);
});

test('Completed ends that exercise rest; so does Undo', async () => {
  await mount();
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  await act(() => api.complete('Barbell_Squat', squatTarget, false));
  expect(api.state.rest).toBeNull();
  await act(() => api.logNext('Dumbbell_Lunges', squatTarget, false));
  await act(() => api.undo('Dumbbell_Lunges'));
  expect(api.state.rest).toBeNull();
});

test('an old focus row for today does not shift the dot count', async () => {
  await saveSession(db, { date: '2026-11-25', focus: 'lower', intervals: false, exercises: [
    { exerciseId: 'Barbell_Squat', targetMin: 6, targetMax: 8, chip: null, plannedSets: 3, sets: [{ weight: 50, reps: 6, seconds: null }] },
  ] });
  await mount();
  expect(api.doneSets('Barbell_Squat')).toEqual([]);
  await act(() => api.logNext('Barbell_Squat', squatTarget, false));
  expect(api.doneSets('Barbell_Squat')).toHaveLength(1);
});

test('setFeedback saves and reloads history', async () => {
  await mount();
  await act(() => api.setFeedback('Barbell_Squat', 'never'));
  expect(api.history.feedback).toEqual({ Barbell_Squat: 'never' });
  await act(() => api.setFeedback('Barbell_Squat', null));
  expect(api.history.feedback).toEqual({});
});
