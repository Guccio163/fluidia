import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { GUEST_ENABLED } from '../config';
import { afterFail, afterWin, newSkill, startLevel, trackFor, withLayout, type Skill } from '../game/adapt';
import { moveLimit } from '../game/config';
import { afterDaily, clampMs, mergeDaily, sameDaily, type DailyResult } from '../game/daily';
import { mechanicsOf, type Mechanic } from '../game/mechanics';
import { emptyProgress, mergeProgress, type Progress } from '../game/progress';
import type { LevelDef, Setup } from '../game/types';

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
  /** Dopasowanie trudności do gracza, też osobno dla każdego konta. Nie trafia do bazy. */
  skills: Record<string, Skill>;
  /** Nicki z rankingu, zapamiętane z bazy. */
  nicks: Record<string, string>;
  /** Zasady, które gra już objaśniła, osobno dla każdego konta na tym urządzeniu. */
  known: Record<string, Mechanic[]>;
  /** Wynik ostatniego rozwiązanego wyzwania każdego konta. */
  dailies: Record<string, DailyResult>;
  /** Czas gry w zaczętym, jeszcze nierozwiązanym wyzwaniu. */
  dailyRuns: Record<string, { day: number; ms: number }>;
  settings: Settings;
}

const KEY = 'fluidia/v2';
const OLD_KEY = 'fluidia/v1';
const listeners = new Set<() => void>();
let state: State = {
  ready: false,
  active: null,
  profiles: {},
  skills: {},
  nicks: {},
  known: {},
  dailies: {},
  dailyRuns: {},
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
  const { [GUEST]: guestSkill, ...skills } = state.skills;
  if (guestSkill) skills[uid] ??= guestSkill;
  const { [GUEST]: guestKnown = [], ...known } = state.known;
  known[uid] = [...new Set([...(known[uid] ?? []), ...guestKnown])];
  const { [GUEST]: guestDaily, ...dailies } = state.dailies;
  const daily = mergeDaily(dailies[uid] ?? null, guestDaily ?? null);
  if (daily) dailies[uid] = daily;
  const { [GUEST]: guestRun, ...dailyRuns } = state.dailyRuns;
  // Zalogowanie się nie może skrócić czasu zaczętego wyzwania.
  if (guestRun && (dailyRuns[uid]?.day !== guestRun.day || dailyRuns[uid].ms < guestRun.ms)) dailyRuns[uid] = guestRun;
  set({ active: uid, profiles, skills, known, dailies, dailyRuns });
}

export function setNick(uid: string, nick: string | null) {
  if ((state.nicks[uid] ?? null) === nick) return;
  const { [uid]: _, ...nicks } = state.nicks;
  set({ nicks: nick ? { ...nicks, [uid]: nick } : nicks });
}

export function forgetProfile(id: string) {
  const { [id]: _, ...profiles } = state.profiles;
  const { [id]: __, ...skills } = state.skills;
  const { [id]: ___, ...nicks } = state.nicks;
  const { [id]: ____, ...known } = state.known;
  const { [id]: _____, ...dailies } = state.dailies;
  const { [id]: ______, ...dailyRuns } = state.dailyRuns;
  set({ active: state.active === id ? null : state.active, profiles, skills, nicks, known, dailies, dailyRuns });
  AsyncStorage.removeItem(OLD_KEY).catch(() => {});
}

const knownNow = () => (state.active && state.known[state.active]) || [];
/** Zasady z tego poziomu, których gracz jeszcze nie poznał, niezależnie od numeru poziomu. */
export const unknownMechanics = (level: Setup) => mechanicsOf(level).filter((m) => !knownNow().includes(m));
export function learnMechanics(mechanics: Mechanic[]) {
  if (state.active) set({ known: { ...state.known, [state.active]: [...new Set([...knownNow(), ...mechanics])] } });
}

const skill = () => (state.active && state.skills[state.active]) || newSkill;
function setSkill(next: Skill) {
  if (state.active) set({ skills: { ...state.skills, [state.active]: next } });
}

/** Rozpoczyna poziom w układzie dobranym do gracza. */
export function openLevel(level: LevelDef): LevelDef {
  const now = startLevel(skill(), level.order);
  if (now !== skill()) setSkill(now);
  return withLayout(level, trackFor(now, level.order));
}

export const failLevel = (order: number) => setSkill(afterFail(skill(), order));

export function completeLevel(level: LevelDef, moves: number) {
  setSkill(afterWin(skill(), moves, level.par, moveLimit(level)));
  if (state.active) setProgress(state.active, mergeProgress(progressOf(state.active), { unlocked: level.order + 1 }));
}

export const dailyOf = (id: string): DailyResult | null => state.dailies[id] ?? null;
export function setDaily(id: string, daily: DailyResult) {
  if (!sameDaily(daily, dailyOf(id))) set({ dailies: { ...state.dailies, [id]: daily } });
}

/** Czas dotychczasowej gry w wyzwanie z tego dnia. */
export const dailyElapsed = (day: number) => {
  const run = state.active ? state.dailyRuns[state.active] : undefined;
  return run?.day === day ? run.ms : 0;
};
export function saveDailyElapsed(day: number, ms: number) {
  if (state.active && dailyOf(state.active)?.day !== day) set({ dailyRuns: { ...state.dailyRuns, [state.active]: { day, ms: Math.round(ms) } } });
}

/** Liczy się pierwsze rozwiązanie danego dnia. */
export function completeDaily(day: number, ms: number) {
  if (!state.active || dailyOf(state.active)?.day === day) return;
  const { [state.active]: _, ...dailyRuns } = state.dailyRuns;
  set({ dailies: { ...state.dailies, [state.active]: afterDaily(dailyOf(state.active), day, clampMs(ms)) }, dailyRuns });
}

export const useDaily = () => useStore((s) => (s.active && s.dailies[s.active]) || null);

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useStore<T>(select: (s: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(state));
}

export const useProgress = () =>
  useStore((s) => (s.active ? s.profiles[s.active] : undefined) ?? emptyProgress);
