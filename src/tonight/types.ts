import type { GroupId } from '../builder';

/** Tonight's weight, reps or minutes for an exercise, set in its edit sheet; null keeps the builder's target. */
export interface Plan { weight: number | null; reps: number | null; minutes: number | null }

export interface Rest { endsAt: number; seconds: number; exerciseId: string; set: number; of: number }

/** Tonight's UI state. Logged sets live in SQLite; this only remembers where he is. */
export interface TonightState {
  version: 3;
  date: string;
  rest: Rest | null;
  /** The exercise of the latest rest; kept after the rest ends, so "Complete set" on the Rest over alert still knows it. */
  lastRest: Omit<Rest, 'endsAt' | 'seconds'> | null;
  opened: GroupId[];
  lastGroup: GroupId | null;
  lastActionAt: number | null;
  firstSetAt: number | null;
  /** Tonight's plan changes by exercise; they apply to the sets still to do. */
  plans: Record<string, Plan>;
}

export type TonightAction =
  | { type: 'open'; group: GroupId; now: number }
  | { type: 'logged'; now: number }
  | { type: 'restStart'; rest: Omit<Rest, 'endsAt'>; now: number }
  | { type: 'restPlus'; seconds: number }
  | { type: 'restEnd' }
  /** The exercise was completed, emptied or undone: its rest (running or last) no longer applies. */
  | { type: 'forgetRest'; exerciseId: string }
  | { type: 'plan'; exerciseId: string; plan: Plan };
