import type { Layout } from './types';

const DAY_MS = 86_400_000;
/** Dni liczymy od 1.01.1970. Pierwsze wyzwanie jest na 31.12.2026, ostatnie na 31.12.2027. */
export const FIRST_DAY = Date.UTC(2026, 11, 31) / DAY_MS;
export const LAST_DAY = Date.UTC(2027, 11, 31) / DAY_MS;

/** Co jest trudnością danego wyzwania. Teksty dla gracza są w i18n. */
export const MODES = ['tight', 'exact', 'noUndo', 'dark', 'locks', 'badges', 'giant'] as const;
export type Mode = (typeof MODES)[number];

export interface DailyLevel extends Layout {
  day: number;
  mode: Mode;
  /** Najwięcej ruchów, w których trzeba skończyć. Przy "exact" to dowiedzione minimum. */
  limit: number;
}

/** Numer dnia według zegara i strefy gracza. */
export const dayOf = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
/** Data bez strefy, więc do wyświetlania w UTC. */
export const dateOf = (day: number) => new Date(day * DAY_MS);

/** Ostatnie rozwiązane wyzwanie i długość serii, która się na nim kończy. */
export interface DailyResult {
  day: number;
  ms: number;
  streak: number;
}

/** Łączy wyniki z dwóch urządzeń. Serie, które się stykają lub nakładają, dają jedną dłuższą. */
export function mergeDaily(a: DailyResult | null, b: DailyResult | null): DailyResult | null {
  if (!a || !b) return a ?? b;
  const [old, last] = a.day <= b.day ? [a, b] : [b, a];
  const start = (r: DailyResult) => r.day - r.streak + 1;
  const joined = old.day >= start(last) - 1;
  return {
    day: last.day,
    ms: old.day === last.day ? Math.min(old.ms, last.ms) : last.ms,
    streak: last.day - (joined ? Math.min(start(old), start(last)) : start(last)) + 1,
  };
}

export function afterDaily(last: DailyResult | null, day: number, ms: number): DailyResult {
  // Wynik z przyszłości oznacza przestawiony zegar, więc nie może przedłużać serii.
  const valid = last && last.day <= day ? last : null;
  return mergeDaily(valid, { day, ms, streak: 1 })!;
}

/** Seria trwa, dopóki gracz nie opuści całego dnia. */
export const liveStreak = (last: DailyResult | null, today: number) => (last && last.day >= today - 1 ? last.streak : 0);

export const sameDaily = (a: DailyResult | null, b: DailyResult | null) =>
  a === b || (!!a && !!b && a.day === b.day && a.ms === b.ms && a.streak === b.streak);

const MAX_MS = 100_000_000;
/** Dzień i czas w jednej liczbie: baza sortuje i filtruje ranking dnia po jednym polu. */
export const scoreOf = (r: Pick<DailyResult, 'day' | 'ms'>) => r.day * MAX_MS + r.ms;
export const dayOfScore = (score: number) => Math.floor(score / MAX_MS);
export const msOfScore = (score: number) => score % MAX_MS;
export const clampMs = (ms: number) => Math.min(MAX_MS - 1, Math.max(1, Math.round(ms)));

/** 83456 -> "1:23,4" */
export function formatTime(ms: number, tenths = false, comma = ','): string {
  const total = Math.floor(ms / 100);
  const s = Math.floor(total / 10);
  const two = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  return `${h ? `${h}:${two(m)}` : m}:${two(s % 60)}${tenths ? `${comma}${total % 10}` : ''}`;
}
