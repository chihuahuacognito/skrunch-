import { act, fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';
import { isZone2, type SessionLog } from '../../builder';
import { LIBRARY } from '../../ui/library';
import { saveSession } from '../../store/history';
import { migrate } from '../../store/schema';
import type { SqlDb } from '../../store/sql';
import { nodeDb } from '../../store/test-utils/nodeDb';
import { saveTonight } from '../../store/tonight';
import { emptyTonight } from '../../tonight';
import { renderApp } from '../../test-utils/renderApp';
import Home from '../../app/index';
import Cardio from '../../app/cardio';
import Stretch from '../../app/stretch';
import History from '../../app/history';
import Group from '../../app/group/[id]';

jest.mock('../../haptics', () => ({ tick: jest.fn(), impact: jest.fn() }));

const ZONE2_ID = LIBRARY.find(isZone2)!.id;

const routes = { index: Home, cardio: Cardio, stretch: Stretch, history: History, 'group/[id]': Group };
const NOW = new Date(2026, 10, 25, 19, 0);
const squat = (date: string, sets: number): SessionLog => ({
  date, focus: 'free', intervals: false,
  exercises: [{ exerciseId: 'Barbell_Squat', targetMin: 6, targetMax: 8, chip: null, plannedSets: 3, sets: Array.from({ length: sets }, () => ({ weight: 60, reps: 6, seconds: null })) }],
});

let db: SqlDb;
beforeEach(async () => {
  jest.useFakeTimers({ now: NOW });
  db = nodeDb();
  await migrate(db);
});
afterEach(() => jest.useRealTimers());

const open = async () => {
  await renderApp(routes, { db });
  await waitFor(() => expect(screen.getByTestId('group-card-quads')).toBeTruthy());
};

const weekly = (from: string, weeks: number) => Array.from({ length: weeks }, (_, i) => {
  const [y, m, d] = from.split('-').map(Number);
  const day = new Date(y, m - 1, d + 7 * i);
  return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
});

test('the header bubbles show sets against target, the behind count and Zone 2 minutes', async () => {
  await open();
  const sets = within(screen.getByTestId('bubble-sets'));
  expect(sets.getByText('0')).toBeTruthy();
  // RNTL trims text before matching, so ' / 76' reads as '/ 76'.
  expect(sets.getByText(/^\/ \d+$/)).toBeTruthy();
  expect(sets.getByText('sets this week')).toBeTruthy();
  expect(within(screen.getByTestId('bubble-behind')).getByText('behind')).toBeTruthy();
  const zone2 = within(screen.getByTestId('bubble-zone2'));
  expect(zone2.getByText('0/150')).toBeTruthy();
  expect(zone2.getByText('Zone 2 min')).toBeTruthy();
});

test('during a deload week the Sets bubble says so', async () => {
  // Weekly sessions from 21 Oct put 25 Nov in week 6 of the block: the deload.
  for (const date of weekly('2026-10-21', 5)) await saveSession(db, squat(date, 3));
  await open();
  expect(within(screen.getByTestId('bubble-sets')).getByText('deload week')).toBeTruthy();
});

test('the tiles replace the old grid: state notes, no BEHIND badge, no week card', async () => {
  await saveSession(db, squat('2026-11-20', 3));
  await open();
  expect(within(screen.getByTestId('group-card-quads')).getByText('↓ behind · 5 days ago')).toBeTruthy();
  expect(within(screen.getByTestId('group-card-calves')).getByText('Low priority')).toBeTruthy();
  expect(screen.queryByText('BEHIND')).toBeNull();
  expect(screen.queryByText('Last 7 days')).toBeNull();
});

test('tapping a tile opens the group screen', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByTestId('group-card-quads')));
  expect(await screen.findByTestId('screen-group-quads')).toBeTruthy();
});

test('a first tap on the figure selects the muscle and its tile; a second tap opens it', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByTestId('hit-back-hamstrings-0')));
  expect(screen.queryByTestId('screen-group-hamstrings')).toBeNull();
  expect(StyleSheet.flatten(screen.getByTestId('group-card-hamstrings').props.style).outlineWidth).toBe(3);
  await act(async () => fireEvent.press(screen.getByTestId('hit-back-hamstrings-1')));
  expect(await screen.findByTestId('screen-group-hamstrings')).toBeTruthy();
});

test('the Sets bubble opens History', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByTestId('bubble-sets')));
  expect(await screen.findByTestId('screen-history')).toBeTruthy();
});

test('the Zone 2 bubble opens Cardio', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByTestId('bubble-zone2')));
  expect(await screen.findByTestId('screen-cardio')).toBeTruthy();
});

test('the Cardio button opens Cardio', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByText('Cardio')));
  expect(await screen.findByTestId('screen-cardio')).toBeTruthy();
});

test('the Stretch button opens Stretch', async () => {
  await open();
  await act(async () => fireEvent.press(screen.getByText('Stretch')));
  expect(await screen.findByTestId('screen-stretch')).toBeTruthy();
});

/** Stamps today's logged sets: the first `firstAgo` minutes ago, every other one `lastAgo` minutes ago. */
const timeSets = async (firstAgo: number, lastAgo: number) => {
  await db.runAsync('UPDATE logged_sets SET logged_at = ?', NOW.getTime() - lastAgo * 60_000);
  await db.runAsync('UPDATE logged_sets SET logged_at = ? WHERE rowid = (SELECT MIN(rowid) FROM logged_sets)', NOW.getTime() - firstAgo * 60_000);
};

test('the Tonight pill appears after the first set, names the group, and reopens it', async () => {
  await saveSession(db, squat('2026-11-25', 6));
  await timeSets(34, 2);
  await saveTonight(db, { ...emptyTonight('2026-11-25'), lastGroup: 'quads' });
  await open();
  const pill = within(await screen.findByTestId('tonight-pill'));
  expect(pill.getByText('Tonight · Quads')).toBeTruthy();
  expect(pill.getByText('6 sets · 34 min')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByTestId('tonight-pill')));
  expect(await screen.findByTestId('screen-group-quads')).toBeTruthy();
});

test('once idle, the minutes stop at the last set', async () => {
  await saveSession(db, squat('2026-11-25', 6));
  await timeSets(90, 50);
  await saveTonight(db, { ...emptyTonight('2026-11-25'), lastGroup: 'quads' });
  await open();
  expect(within(await screen.findByTestId('tonight-pill')).getByText('6 sets · 40 min')).toBeTruthy();
});

test('with sets but no muscle group tonight the pill only says Tonight and stays put', async () => {
  const walk: SessionLog = {
    date: '2026-11-25', focus: 'free', intervals: false,
    exercises: [{ exerciseId: ZONE2_ID, targetMin: 1, targetMax: 1, chip: null, plannedSets: 1, sets: [{ weight: 0, reps: null, seconds: 600 }] }],
  };
  await saveSession(db, walk);
  await timeSets(1, 1);
  await saveTonight(db, emptyTonight('2026-11-25'));
  await open();
  const pill = within(await screen.findByTestId('tonight-pill'));
  expect(pill.getByText('Tonight')).toBeTruthy();
  expect(pill.getByText('1 set · 1 min')).toBeTruthy();
  await act(async () => fireEvent.press(screen.getByTestId('tonight-pill')));
  expect(screen.getByTestId('bubble-sets')).toBeTruthy();
});

test('no Tonight pill before the first set', async () => {
  await open();
  expect(screen.queryByTestId('tonight-pill')).toBeNull();
});

test('a running rest reopens the last group on launch', async () => {
  await saveTonight(db, {
    ...emptyTonight('2026-11-25'), lastGroup: 'quads', lastActionAt: NOW.getTime() - 60_000,
    rest: { endsAt: NOW.getTime() + 60_000, seconds: 120, exerciseId: 'Barbell_Squat', set: 1, of: 3 },
  });
  await renderApp(routes, { db });
  expect(await screen.findByTestId('screen-group-quads')).toBeTruthy();
});

test('a last action over 45 minutes ago stays on Home', async () => {
  await saveTonight(db, { ...emptyTonight('2026-11-25'), lastGroup: 'quads', lastActionAt: NOW.getTime() - 46 * 60_000 });
  await open();
  expect(screen.queryByTestId('screen-group-quads')).toBeNull();
});

test('after the 04:00 rollover the pill disappears', async () => {
  await saveSession(db, squat('2026-11-25', 6));
  await saveTonight(db, emptyTonight('2026-11-25'));
  await open();
  expect(await screen.findByTestId('tonight-pill')).toBeTruthy();
  await act(async () => {
    jest.setSystemTime(new Date(2026, 10, 26, 4, 1));
    jest.advanceTimersByTime(60_000);
  });
  await waitFor(() => expect(screen.queryByTestId('tonight-pill')).toBeNull());
  expect(within(screen.getByTestId('group-card-quads')).getByText('Yesterday')).toBeTruthy();
});

describe('review fixes', () => {
  test('opening a muscle from the figure clears the selection, so Home is not left with a frozen muscle', async () => {
    await open();
    await act(async () => fireEvent.press(screen.getByTestId('hit-back-hamstrings-0')));
    await act(async () => fireEvent.press(screen.getByTestId('hit-back-hamstrings-0')));
    expect(await screen.findByTestId('screen-group-hamstrings')).toBeTruthy();
    await act(async () => router.back());
    expect(StyleSheet.flatten((await screen.findByTestId('group-card-hamstrings')).props.style).outlineWidth).toBeUndefined();
  });

  test('the bubble numbers stay on one line, shrinking to fit', async () => {
    await open();
    for (const id of ['bubble-sets', 'bubble-behind', 'bubble-zone2']) {
      const big = screen.getByTestId(`${id}-value`);
      expect(big.props.numberOfLines).toBe(1);
      expect(big.props.adjustsFontSizeToFit).toBe(true);
    }
  });

  test('the figure panels fit the space Home has left, at the spec shape', async () => {
    await open();
    const panels = screen.getByTestId('panel-front').parent!;
    // A short area: the height limits the panels, so they shrink instead of pushing Home into scrolling.
    await act(async () => fireEvent(panels, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 380, height: 200 } } }));
    for (const side of ['front', 'back']) {
      const style = StyleSheet.flatten(screen.getByTestId(`panel-${side}`).props.style);
      expect(style.height).toBeCloseTo(200);
      expect(style.width).toBeCloseTo(200 * 172 / 248);
    }
    // A tall area: the half width limits them.
    await act(async () => fireEvent(panels, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 380, height: 900 } } }));
    expect(StyleSheet.flatten(screen.getByTestId('panel-front').props.style).width).toBeCloseTo(187);
  });
});
