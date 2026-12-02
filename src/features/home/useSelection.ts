import { useState } from 'react';
import type { GroupId } from '../../builder';

/**
 * Home's figure selection (plan, call 2): a first tap selects a muscle and outlines its tile, a second tap on it
 * opens the group. Opening any group clears the selection: Home stays mounted underneath, and a kept selection would
 * come back outlined with its animation frozen.
 */
export function useSelection(go: (g: GroupId) => void): { selected: GroupId | null; select(g: GroupId): void; open(g: GroupId): void } {
  const [selected, setSelected] = useState<GroupId | null>(null);
  const open = (g: GroupId) => {
    setSelected(null);
    go(g);
  };
  const select = (g: GroupId) => (g === selected ? open(g) : setSelected(g));
  return { selected, select, open };
}
