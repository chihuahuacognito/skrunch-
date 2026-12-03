import { createContext, useContext } from 'react';
import type { CardPick, Feedback, GroupId, GroupInput, History, LoggedSet, Role, Target } from '../../builder';
import type { TonightState } from '../../tonight';

export interface TonightApi {
  ready: boolean;
  today: string;
  /** Everything logged, tonight included. */
  history: History;
  state: TonightState;
  /** History, tonight included, for status and summaries. */
  input: GroupInput;
  /** Marks the group opened tonight and, the first time ever, seeds its list from today's pick. */
  openGroup(group: GroupId): void;
  /** The group's stored list in its stored order; null until the group is seeded. */
  lineupOf(group: GroupId): CardPick[] | null;
  /** Appends the exercise (main only if the list has none and it qualifies). Adding one already listed does nothing. */
  addToLineup(group: GroupId, exerciseId: string): Promise<void>;
  /** Removes the exercise from the list; returns what restoreToLineup needs to put it back, or null if it was not listed. */
  removeFromLineup(group: GroupId, exerciseId: string): Promise<{ pick: CardPick; position: number } | null>;
  restoreToLineup(group: GroupId, pick: CardPick, position: number): Promise<void>;
  /** Every exercise the owner could add to the group, best first. */
  candidatesFor(group: GroupId): string[];
  /** The role from the first list holding the exercise, else its natural role; an id not in the library is an accessory. */
  roleOf(exerciseId: string): Role;
  /** Tonight's target, from history before tonight, so it never moves mid-session. */
  targetOf(exerciseId: string): Target;
  logDot(exerciseId: string, index: number, target: Target, intervals: boolean): Promise<void>;
  complete(exerciseId: string, target: Target, intervals: boolean): Promise<void>;
  edit(exerciseId: string, sets: LoggedSet[], target: Target, intervals: boolean): Promise<void>;
  undo(exerciseId: string): Promise<void>;
  restPlus(seconds: number): void;
  restSkip(): void;
  doneSets(exerciseId: string): LoggedSet[];
  /** True once per app launch: Home uses it to reopen the last group only on launch. */
  claimReopen(): boolean;
  /** Saves More / Less / Never (null clears) and reloads history, so picks follow at once. Never also empties it from every list. */
  setFeedback(exerciseId: string, value: Feedback | null): Promise<void>;
}

export const TonightContext = createContext<TonightApi | null>(null);

export function useTonight(): TonightApi {
  const api = useContext(TonightContext);
  if (!api) throw new Error('useTonight must be used inside a TonightProvider');
  return api;
}
