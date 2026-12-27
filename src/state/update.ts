import type { Release } from '../game/release';

export type UpdateStep = 'idle' | 'downloading' | 'ready' | 'failed';
export interface UpdateState {
  /** Nowsza wersja, bez której nie da się grać dalej, albo null. */
  release: Release | null;
  step: UpdateStep;
  /** Od 0 do 1. */
  progress: number;
}

const none: UpdateState = { release: null, step: 'idle', progress: 0 };

// Strona jest zawsze aktualna, a iPhone aktualizuje gry przez App Store. Wersja dla Androida: update.android.ts
export const useUpdate = () => none;
export const startUpdateChecks = (): (() => void) => () => {};
export async function installUpdate() {}
