import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import list from '../../levels/daily.json';
import { dayOf, FIRST_DAY, type DailyLevel } from '../game/daily';
import { dailyElapsed, saveDailyElapsed } from './store';

/** Wyzwanie z danego dnia albo undefined poza okresem, na który są przygotowane. */
export const challengeOn = (day: number) => (list as DailyLevel[])[day - FIRST_DAY] as DailyLevel | undefined;

/** Dzisiejszy dzień; sam się zmienia o północy. */
export function useToday(): number {
  const [today, setToday] = useState(() => dayOf(new Date()));
  useEffect(() => {
    const check = () => setToday(dayOf(new Date()));
    const timer = setInterval(check, 15_000);
    const app = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      app.remove();
    };
  }, []);
  return today;
}

const SAVE_EVERY_MS = 5_000;

/** Zegar, który biegnie tylko podczas gry. Zapisuje się co kilka sekund, więc zamknięcie gry go nie wyzeruje. */
export function usePlayClock(day: number, running: boolean): () => number {
  const clock = useRef({ total: -1, since: null as number | null });
  const elapsed = useCallback(() => {
    const c = clock.current;
    if (c.total < 0) c.total = dailyElapsed(day);
    return c.total + (c.since === null ? 0 : performance.now() - c.since);
  }, [day]);
  useEffect(() => {
    if (!running) return;
    const c = clock.current;
    c.total = elapsed();
    c.since = performance.now();
    const timer = setInterval(() => saveDailyElapsed(day, elapsed()), SAVE_EVERY_MS);
    return () => {
      clearInterval(timer);
      c.total = elapsed();
      c.since = null;
      saveDailyElapsed(day, c.total);
    };
  }, [day, running, elapsed]);
  return elapsed;
}
