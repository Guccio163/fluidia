import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export interface Result {
  stars: 1 | 2 | 3;
  moves: number;
}
export interface Settings {
  sound: boolean;
  vibration: boolean;
  symbols: boolean;
  language: 'auto' | 'pl' | 'en';
}
export interface State {
  ready: boolean;
  tester: boolean;
  /** Numer najdalszego odblokowanego poziomu. */
  unlocked: number;
  /** Najlepsze wyniki według identyfikatora poziomu. */
  results: Record<string, Result>;
  settings: Settings;
}

const KEY = 'fluidia/v1';
const listeners = new Set<() => void>();
let state: State = {
  ready: false,
  tester: false,
  unlocked: 1,
  results: {},
  settings: { sound: true, vibration: true, symbols: false, language: 'auto' },
};

function set(patch: Partial<State>, persist = true) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
  if (persist) {
    const { ready: _, ...saved } = state;
    AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch((e) => console.warn('Zapis postępu nie powiódł się', e));
  }
}

export async function loadStore() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const saved = raw ? (JSON.parse(raw) as Partial<State>) : {};
    set({ ...saved, settings: { ...state.settings, ...saved.settings }, ready: true }, false);
  } catch (e) {
    console.warn('Odczyt postępu nie powiódł się', e);
    set({ ready: true }, false);
  }
}

export const getState = () => state;
export const setTester = (tester: boolean) => set({ tester });
export const setSettings = (patch: Partial<Settings>) => set({ settings: { ...state.settings, ...patch } });

/** Zostaje zawsze lepszy wynik, a odblokowane poziomy nigdy się nie cofają. */
export function mergeResult(a: Result | undefined, b: Result): Result {
  if (!a) return b;
  return { stars: Math.max(a.stars, b.stars) as Result['stars'], moves: Math.min(a.moves, b.moves) };
}

export function saveResult(id: string, order: number, result: Result) {
  set({
    results: { ...state.results, [id]: mergeResult(state.results[id], result) },
    unlocked: Math.max(state.unlocked, order + 1),
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(state));
}
