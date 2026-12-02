import { useReducedMotion } from 'react-native-reanimated';

/** True when animations should run: every looping animation in the app checks this (Android "Remove animations"). */
export function useMotion(): boolean {
  return !useReducedMotion();
}
