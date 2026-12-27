import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { GUEST_ENABLED } from '../config';
import { emptyProgress, mergeProgress, type Progress } from '../game/progress';

export interface Settings {
  sound: boolean;
  vibration: boolean;
  symbols: boolean;
  language: 'auto' | 'pl' | 'en';
}

/** Gra bez konta. Nazwa klucza zostaje z pierwszych wersji, żeby nie zgubić zapisanego postępu. */
export const GUEST = 'tester';

export interface State {
  ready: boolean;
  /** Kto teraz gra: identyfikator konta, GUEST albo null na ekranie startowym. */
  active: string | null;
  /** Postęp osobno dla każdego konta na tym urządzeniu. */
  profiles: Record<string, Progress>;
  settings: Settings;
}

const KEY = 'fluidia/v2';
const OLD_KEY = 'fluidia/v1';
const listeners = new Set<() => void>();
let state: State = {
  ready: false,
  active: null,
  profiles: {},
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
    const saved = raw ? (JSON.parse(raw) as Partial<State>) : await migrate();
    // W aplikacji na telefon trzeba się zalogować. Postęp bez konta czeka i przejdzie na nie po logowaniu.
    if (saved.active === GUEST && !GUEST_ENABLED) saved.active = null;
    set({ ...saved, settings: { ...state.settings, ...saved.settings }, ready: true }, false);
  } catch (e) {
    console.warn('Odczyt postępu nie powiódł się', e);
    set({ ready: true }, false);
  }
}

/** Pierwsza wersja APK zapisywała postęp bez konta w innym układzie. */
async function migrate(): Promise<Partial<State>> {
  const raw = await AsyncStorage.getItem(OLD_KEY);
  if (!raw) return {};
  const old = JSON.parse(raw) as Partial<Progress> & { tester?: boolean; settings?: Settings };
  return {
    active: old.tester ? GUEST : null,
    profiles: { [GUEST]: { unlocked: old.unlocked ?? 1 } },
    ...(old.settings ? { settings: old.settings } : {}),
  };
}

export const getState = () => state;
export const setSettings = (patch: Partial<Settings>) => set({ settings: { ...state.settings, ...patch } });
export const setActive = (active: string | null) => set({ active });

export const progressOf = (id: string): Progress => state.profiles[id] ?? emptyProgress;

export function setProgress(id: string, progress: Progress) {
  set({ profiles: { ...state.profiles, [id]: progress } });
}

/** Po zalogowaniu postęp gościa przechodzi na konto. */
export function enterAccount(uid: string) {
  const { [GUEST]: guest, ...profiles } = state.profiles;
  profiles[uid] = mergeProgress(profiles[uid] ?? emptyProgress, guest ?? emptyProgress);
  set({ active: uid, profiles });
}

export function forgetProfile(id: string) {
  const { [id]: _, ...profiles } = state.profiles;
  set({ active: state.active === id ? null : state.active, profiles });
  AsyncStorage.removeItem(OLD_KEY).catch(() => {});
}

export function completeLevel(order: number) {
  if (state.active) setProgress(state.active, mergeProgress(progressOf(state.active), { unlocked: order + 1 }));
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(state));
}

export const useProgress = () =>
  useStore((s) => (s.active ? s.profiles[s.active] : undefined) ?? emptyProgress);
