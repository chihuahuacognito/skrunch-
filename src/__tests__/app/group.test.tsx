import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import type { LoggedSet, SessionLog } from '../../builder';
import { loadHistory, saveSession } from '../../store/history';
import { loadLineups, removeFromLineup, seedLineup } from '../../store/lineups';
import { migrate } from '../../store/schema';
import type { SqlDb } from '../../store/sql';
import { nodeDb } from '../../store/test-utils/nodeDb';
import { renderApp } from '../../test-utils/renderApp';
import { LIBRARY } from '../../ui/library';
import Home from '../../app/index';
import Group from '../../app/group/[id]';

jest.mock('../../haptics', () => ({ tick: jest.fn(), impact: jest.fn() }));
jest.mock('expo-keep-awake', () => ({ useKeepAwake: jest.fn() }));

const routes = { index: Home, 'group/[id]': Group };
const TODAY = '2026-11-25';
const NAME = new Map(LIBRARY.map(e => [e.id, e.name]));
const day = (date: string, id: string, sets: LoggedSet[], targetMin: number): SessionLog => ({
  date, focus: 'free', intervals: false,
  exercises: [{ exerciseId: id, targetMin, targetMax: 8, chip: null, plannedSets: 3, sets }],
});
const sets = (n: number, weight: number, reps: number): LoggedSet[] => Array.from({ length: n }, () => ({ weight, reps, seconds: null }));

let db: SqlDb;
beforeEach(async () => {
  jest.useFakeTimers({ now: new Date(2026, 10, 25, 19, 0) });
  db = nodeDb();
  await migrate(db);
  // Squat 9 days ago, 3 x 5 @ 60 kg at a target of 5: tonight's target is 3 x 6 @ 60 kg.
  await saveSession(db, day('2026-11-16', 'Barbell_Squat', sets(3, 60, 5), 5));
});
afterEach(() => jest.useRealTimers());

const mount = (group = 'quads') => renderApp(routes, { db, initialUrl: `/group/${group}` });
const open = async (group = 'quads') => {
  const r = await mount(group);
  await waitFor(() => expect(screen.getAllByTestId(/^lineup-card-/)).toHaveLength(3));
  return r;
};
const cardIds = () => screen.queryAllByTestId(/^lineup-card-/).map(c => c.props.testID.replace('lineup-card-', '') as string);
const tonight = async (id: string) =>
  (await loadHistory(db)).sessions.filter(s => s.date === TODAY).flatMap(s => s.exercises).find(x => x.exerciseId === id)?.sets ?? [];
const press = (testID: string) => fireEvent.press(screen.getByTestId(testID));
/** Lets queued sqlite writes and the re-render after them land. */
const flush = () => act(async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); });
const fresh = () => cardIds().find(id => within(screen.getByTestId(`lineup-card-${id}`)).queryByText(/set weight/))!;
const remove = async (id: string) => {
  await press(`menu-${id}`);
  await press(`menu-remove-${id}`);
  await flush();
};

test('renders the header, the section line and 3 cards; the main lift shows its exact target and last line', async () => {
  await open();
  const header = within(screen.getByTestId('group-header-full'));
  expect(header.getByText('Quads')).toBeTruthy();
  expect(header.getByText('Rested · last worked 9 days ago')).toBeTruthy();
  expect(header.getByText('This week')).toBeTruthy();
  expect(screen.getByText('Exercises')).toBeTruthy();
  expect(screen.getByText('Adds and removes are kept for next time')).toBeTruthy();
  expect(cardIds()[0]).toBe('Barbell_Squat');
  const card = within(screen.getByTestId('lineup-card-Barbell_Squat'));
  expect(card.getByText('3 × 6 @ 60 kg')).toBeTruthy();
  expect(card.getByText('Last: 9 days ago · 60 kg × 5')).toBeTruthy();
  expect(screen.getByTestId('add-exercise')).toBeTruthy();
  expect(screen.queryByText('MAIN LIFT')).toBeNull();
  expect(screen.queryByText('Completed')).toBeNull();
});

test('a set button logs one set and shows the rest at 2:00; a double tap logs once', async () => {
  await open();
  await press('set-Barbell_Squat-0');
  await press('set-Barbell_Squat-0');
  await flush();
  expect(await tonight('Barbell_Squat')).toEqual(sets(1, 60, 6));
  const rest = () => within(screen.getByTestId('rest-panel'));
  expect(rest().getByText('2:00')).toBeTruthy();
  expect(rest().getByText('Barbell Squat · set 1 of 3')).toBeTruthy();
  await fireEvent.press(rest().getByText('+15 s'));
  await waitFor(() => expect(rest().getByText('2:15')).toBeTruthy());
  await fireEvent.press(rest().getByText('Skip'));
  await waitFor(() => expect(screen.queryByTestId('rest-panel')).toBeNull());
});

test('a tap on a later set than the next one is ignored', async () => {
  await open();
  await press('set-Barbell_Squat-2');
  await flush();
  expect(await tonight('Barbell_Squat')).toEqual([]);
});

test('the third set completes the exercise and still rests', async () => {
  await open();
  for (const i of [0, 1, 2]) {
    await press(`set-Barbell_Squat-${i}`);
    await flush();
  }
  await waitFor(() => expect(screen.getByTestId('undo-Barbell_Squat')).toBeTruthy());
  expect(within(screen.getByTestId('lineup-card-Barbell_Squat')).getByText('3 × 6 @ 60 kg')).toBeTruthy();
  expect(await screen.findByTestId('rest-panel')).toBeTruthy();
});

test('Mark all sets done fills the remaining sets without a rest; Undo empties them', async () => {
  await open();
  await press('menu-Barbell_Squat');
  await press('menu-all-Barbell_Squat');
  await flush();
  expect(await tonight('Barbell_Squat')).toHaveLength(3);
  expect(await screen.findByTestId('undo-Barbell_Squat')).toBeTruthy();
  expect(screen.queryByTestId('rest-panel')).toBeNull();
  await press('undo-Barbell_Squat');
  await flush();
  expect(await tonight('Barbell_Squat')).toEqual([]);
  expect(await screen.findByTestId('set-Barbell_Squat-0')).toBeTruthy();
});

test('a first-time loaded lift asks for the weight on its first set, then logs and rests', async () => {
  await open();
  const id = fresh();
  expect(id).toBeDefined();
  await press(`set-${id}-0`);
  expect(await tonight(id)).toEqual([]);
  await fireEvent.changeText(await screen.findByLabelText('Weight'), '12.5');
  await fireEvent.press(screen.getByText('Save'));
  await flush();
  expect((await tonight(id))[0]?.weight).toBe(12.5);
  expect(await screen.findByTestId('rest-panel')).toBeTruthy();
  await press(`set-${id}-1`);
  await flush();
  expect(await tonight(id)).toHaveLength(2);
});

test('Edit to 2 sets of 7 replaces tonight sets and keeps the set buttons at 2', async () => {
  await open();
  await press('target-Barbell_Squat');
  await fireEvent.changeText(await screen.findByLabelText('Reps'), '7');
  await fireEvent.press(screen.getByLabelText('More sets'));
  await fireEvent.press(screen.getByLabelText('More sets'));
  await fireEvent.press(screen.getByText('Save'));
  await flush();
  expect(await tonight('Barbell_Squat')).toEqual(sets(2, 60, 7));
  await waitFor(() => expect(screen.getByTestId('set-check-Barbell_Squat-1')).toBeTruthy());
  expect(screen.queryByTestId('set-check-Barbell_Squat-2')).toBeNull();
  expect(screen.queryByTestId('undo-Barbell_Squat')).toBeNull();
});

test('the warm-up row shows before the first set of the evening, opens, and goes after the set', async () => {
  await open();
  const row = screen.getByText(/^Warm-up · \d moves · ~5 min$/);
  await fireEvent.press(row);
  expect(screen.getByTestId('warmup-row').props.accessibilityState).toMatchObject({ expanded: true });
  await press('set-Barbell_Squat-0');
  await waitFor(() => expect(screen.queryByText(/^Warm-up ·/)).toBeNull());
});

test('the Tonight tile turns to enough at 8 direct sets tonight', async () => {
  await saveSession(db, day(TODAY, 'Leg_Press', sets(8, 100, 10), 10));
  await open();
  const header = within(screen.getByTestId('group-header-full'));
  expect(header.getByText('Tonight · enough')).toBeTruthy();
  expect(header.getByText(' / ~8 sets')).toBeTruthy();
});

test('the Home chip returns Home', async () => {
  await open();
  await press('chip-home');
  expect(await screen.findByTestId('group-card-quads')).toBeTruthy();
});

test('an unknown group id redirects Home', async () => {
  await renderApp(routes, { db, initialUrl: '/group/neck' });
  expect(await screen.findByTestId('group-card-quads')).toBeTruthy();
});

test('the picture opens the detail sheet with instructions, feedback and the in-list state', async () => {
  await open();
  await press('watch-Barbell_Squat');
  expect(await screen.findByText('More of this')).toBeTruthy();
  expect(screen.getByText('Last 5')).toBeTruthy();
  expect(screen.getByTestId('detail-in')).toBeTruthy();
  expect(screen.queryByTestId('detail-add')).toBeNull();
});

test('a loaded lift cannot be saved at 0 kg', async () => {
  await open();
  await press(`set-${fresh()}-0`);
  await fireEvent.changeText(await screen.findByLabelText('Weight'), '0');
  expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
});

test('a loaded lift logged at 0 kg before still shows its weight field in Edit', async () => {
  await saveSession(db, day('2026-11-20', 'Leg_Press', sets(3, 0, 10), 10));
  await open();
  expect(cardIds()[0]).toBe('Leg_Press');
  await press('target-Leg_Press');
  expect(await screen.findByLabelText('Weight')).toBeTruthy();
});

test('Edit before any set starts at 0 sets done, so saving does not mark the exercise complete', async () => {
  await open();
  await press('menu-Barbell_Squat');
  await press('menu-edit-Barbell_Squat');
  await fireEvent.changeText(await screen.findByLabelText('Reps'), '7');
  await fireEvent.press(screen.getByText('Save'));
  await flush();
  expect(await tonight('Barbell_Squat')).toEqual([]);
  expect(screen.queryByTestId('undo-Barbell_Squat')).toBeNull();
});

test('opens with the seeded list; the list survives a remount and a new day', async () => {
  const first = await open();
  const ids = cardIds();
  await flush();
  expect((await loadLineups(db)).quads?.map(c => c.exerciseId)).toEqual(ids);
  await first.unmount();
  // A stored change the screen can only show by reading the list, not by seeding it again.
  await removeFromLineup(db, 'quads', ids[1]);
  jest.setSystemTime(new Date(2026, 10, 26, 19, 0));
  await mount();
  await waitFor(() => expect(cardIds()).toEqual([ids[0], ids[2]]));
});

test('Add exercise: toggle a row adds a card at the end and keeps it after remount', async () => {
  const first = await open();
  const before = cardIds();
  await press('add-exercise');
  expect(await screen.findByText('Add to Quads')).toBeTruthy();
  const rows = screen.getAllByTestId(/^add-toggle-/).map(r => r.props.testID.replace('add-toggle-', '') as string);
  expect(rows.some(r => before.includes(r))).toBe(false);
  const added = rows[0];
  await press(`add-toggle-${added}`);
  await flush();
  await waitFor(() => expect(cardIds()).toEqual([...before, added]));
  // Added while the sheet is open: still listed, marked as added.
  expect(screen.getByTestId(`add-toggle-${added}`).props.accessibilityState).toMatchObject({ selected: true });
  await press('add-done');
  await waitFor(() => expect(screen.queryByText('Add to Quads')).toBeNull());
  // Reopened, the sheet no longer lists it and the search is empty.
  await press('add-exercise');
  expect(await screen.findByText('Add to Quads')).toBeTruthy();
  expect(screen.queryByTestId(`add-toggle-${added}`)).toBeNull();
  expect(screen.getByPlaceholderText('Search exercises').props.value).toBe('');
  await press('add-done');
  await first.unmount();
  await mount();
  await waitFor(() => expect(cardIds()).toEqual([...before, added]));
});

test('the Add sheet search resets on each open', async () => {
  await open();
  await press('add-exercise');
  await fireEvent.changeText(await screen.findByPlaceholderText('Search exercises'), 'zzz');
  expect(screen.queryAllByTestId(/^add-toggle-/)).toHaveLength(0);
  await press('add-done');
  await press('add-exercise');
  expect((await screen.findByPlaceholderText('Search exercises')).props.value).toBe('');
  expect(screen.queryAllByTestId(/^add-toggle-/).length).toBeGreaterThan(0);
});

test('the Add sheet picture opens the demo; Add to Quads adds and closes', async () => {
  await open();
  const before = cardIds();
  await press('add-exercise');
  const id = (await screen.findAllByTestId(/^add-watch-/))[1].props.testID.replace('add-watch-', '') as string;
  await press(`add-watch-${id}`);
  expect(await screen.findByText('Last 5')).toBeTruthy();
  expect(screen.getByTestId('detail-add')).toBeTruthy();
  expect(screen.getByText('Add to Quads')).toBeTruthy();
  await press('detail-add');
  await flush();
  await waitFor(() => expect(screen.queryByText('Last 5')).toBeNull());
  await waitFor(() => expect(cardIds()).toEqual([...before, id]));
  // Back in the Add sheet, the row shows as added; its demo now shows the in-list state.
  expect(screen.getByTestId(`add-toggle-${id}`).props.accessibilityState).toMatchObject({ selected: true });
  await press(`add-watch-${id}`);
  expect(await screen.findByTestId('detail-in')).toBeTruthy();
});

test('remove hides the card, the toast says the sets are kept, Undo restores the position', async () => {
  await open();
  const ids = cardIds();
  await press('set-Barbell_Squat-0');
  await flush();
  await press('menu-Barbell_Squat');
  expect(screen.getByText('Remove from Quads')).toBeTruthy();
  await press('menu-remove-Barbell_Squat');
  await flush();
  expect(cardIds()).toEqual(ids.filter(x => x !== 'Barbell_Squat'));
  expect(screen.getByText('Removed Barbell Squat · your 1 set tonight is kept')).toBeTruthy();
  expect(await tonight('Barbell_Squat')).toHaveLength(1);
  expect((await loadLineups(db)).quads?.map(c => c.exerciseId)).not.toContain('Barbell_Squat');
  await press('toast-action');
  await flush();
  await waitFor(() => expect(cardIds()).toEqual(ids));
  expect(screen.queryByTestId('toast-action')).toBeNull();
  expect((await loadLineups(db)).quads?.map(c => c.exerciseId)).toEqual(ids);
});

test('removing with no sets logged names the group; the toast hides itself after 5 s', async () => {
  await open();
  const id = cardIds()[2];
  await remove(id);
  expect(screen.getByText(`Removed ${NAME.get(id)} from Quads`)).toBeTruthy();
  await act(async () => { jest.advanceTimersByTime(5000); });
  expect(screen.queryByText(`Removed ${NAME.get(id)} from Quads`)).toBeNull();
  expect(cardIds()).not.toContain(id);
});

test('removing the exercise with a running rest keeps the rest panel', async () => {
  await open();
  await press('set-Barbell_Squat-0');
  await flush();
  expect(screen.getByTestId('rest-panel')).toBeTruthy();
  await remove('Barbell_Squat');
  expect(cardIds()).not.toContain('Barbell_Squat');
  expect(within(screen.getByTestId('rest-panel')).getByText('Barbell Squat · set 1 of 3')).toBeTruthy();
  expect(await tonight('Barbell_Squat')).toHaveLength(1);
});

test('an emptied group shows only the header and Add exercise after remount', async () => {
  const first = await open();
  for (const id of cardIds()) await remove(id);
  expect(cardIds()).toEqual([]);
  await first.unmount();
  await mount();
  await waitFor(() => expect(screen.getByTestId('add-exercise')).toBeTruthy());
  await flush();
  expect(screen.getByTestId('group-header-full')).toBeTruthy();
  expect(cardIds()).toEqual([]);
  expect(screen.queryByText(/^Warm-up ·/)).toBeNull();
  expect((await loadLineups(db)).quads).toEqual([]);
});

test('scrolling past 40 shows the mini header; back to top restores it', async () => {
  await open();
  const scroll = (y: number) => fireEvent.scroll(screen.getByTestId('group-scroll'), { nativeEvent: { contentOffset: { x: 0, y } } });
  await scroll(30);
  expect(screen.getByTestId('group-header-full')).toBeTruthy();
  await scroll(60);
  expect(screen.getByTestId('group-header-mini')).toBeTruthy();
  expect(screen.queryByTestId('group-header-full')).toBeNull();
  await scroll(20);
  expect(screen.getByTestId('group-header-mini')).toBeTruthy();
  await scroll(0);
  expect(screen.getByTestId('group-header-full')).toBeTruthy();
});

test('a list id missing from the library is skipped', async () => {
  await seedLineup(db, 'quads', [
    { exerciseId: 'Renamed_Lift', role: 'main' },
    { exerciseId: 'Barbell_Squat', role: 'main' },
  ]);
  await mount();
  await waitFor(() => expect(cardIds()).toEqual(['Barbell_Squat']));
  await press('add-exercise');
  expect(await screen.findByText('Add to Quads')).toBeTruthy();
  expect(screen.queryByTestId('add-toggle-Renamed_Lift')).toBeNull();
  expect((await loadLineups(db)).quads?.map(c => c.exerciseId)).toEqual(['Renamed_Lift', 'Barbell_Squat']);
});
