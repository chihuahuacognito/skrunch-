import { useReducedMotion } from 'react-native-reanimated';

/**
 * True when animations should run: every looping animation in the app checks this. Off under Android "Remove
 * animations", and off while the screen is not `active` (Home stays mounted under every other screen, and its loops
 * would otherwise keep the UI thread busy through a whole workout).
 */
export function useMotion(active = true): boolean {
  return !useReducedMotion() && active;
}
