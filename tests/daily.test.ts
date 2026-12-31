import { describe, expect, it, vi } from 'vitest';
import list from '../levels/daily.json';
import {
  afterDaily, dateOf, dayOf, dayOfScore, FIRST_DAY, formatTime, LAST_DAY, liveStreak, mergeDaily, MODES, msOfScore, scoreOf, type DailyLevel,
} from '../src/game/daily';
import { rankTimes, streakOf } from '../src/game/ranking';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { setItem: async () => {}, getItem: async () => null, removeItem: async () => {} } }));
vi.mock('../src/config', () => ({ GUEST_ENABLED: true }));
const store = await import('../src/state/store');
const all = list as DailyLevel[];

describe('wyzwania', () => {
  it('są na każdy dzień od 31.12.2026 do 31.12.2027 i się nie powtarzają', () => {
    expect(all.map((l) => l.day)).toEqual(Array.from({ length: 366 }, (_, i) => FIRST_DAY + i));
    expect(dateOf(FIRST_DAY).toISOString()).toMatch(/^2026-12-31/);
    expect(dateOf(LAST_DAY).toISOString()).toMatch(/^2027-12-31/);
    expect(new Set(all.map((l) => l.id)).size).toBe(366);
    expect(new Set(all.map((l) => l.vials.join())).size).toBe(366);
  });
  it('każdy motyw jest raz w tygodniu i nigdy dwa dni z rzędu', () => {
    for (let i = 0; i + 7 <= all.length; i += 7) expect(new Set(all.slice(i, i + 7).map((l) => l.mode)).size).toBe(MODES.length);
    expect(all.some((l, i) => i > 0 && l.mode === all[i - 1].mode)).toBe(false);
  });
  it('motyw zgadza się z planszą', () => {
    for (const l of all) {
      const plain = l.vials.filter((v, i) => !v && !l.labels?.[i]).length;
      if (l.mode === 'tight') expect(plain).toBe(1);
      if (l.mode === 'badges') expect(plain).toBe(0);
      if (l.mode === 'locks') expect(l.locks!.filter(Boolean).length).toBeGreaterThanOrEqual(2);
      expect(!!l.hidden).toBe(l.mode === 'dark');
      expect(l.limit).toBeGreaterThanOrEqual(l.par);
    }
  });
});

describe('serie i czas', () => {
  const r = (day: number, streak: number, ms = 60_000) => ({ day, streak, ms });
  it('dzień bierze z zegara gracza', () => {
    expect(dayOf(new Date(2027, 0, 1, 0, 0, 1))).toBe(FIRST_DAY + 1);
    expect(dayOf(new Date(2026, 11, 31, 23, 59, 59))).toBe(FIRST_DAY);
  });
  it('rośnie dzień po dniu, a po przerwie zaczyna się od nowa', () => {
    expect(afterDaily(null, 100, 5000)).toEqual(r(100, 1, 5000));
    expect(afterDaily(r(100, 4), 101, 5000).streak).toBe(5);
    expect(afterDaily(r(100, 4), 102, 5000).streak).toBe(1);
    expect(afterDaily(r(150, 9), 102, 5000)).toEqual(r(102, 1, 5000));
    expect([100, 101, 102].map((today) => liveStreak(r(100, 4), today))).toEqual([4, 4, 0]);
  });
  it('łączy wyniki z dwóch urządzeń niezależnie od kolejności', () => {
    const cases: [ReturnType<typeof r>, ReturnType<typeof r>, ReturnType<typeof r>][] = [
      [r(100, 4), r(101, 1), r(101, 5)],
      [r(100, 4), r(103, 2), r(103, 2)],
      [r(100, 4, 9000), r(100, 1, 7000), r(100, 4, 7000)],
      [r(100, 9), r(102, 5), r(102, 11)],
    ];
    for (const [a, b, out] of cases) {
      expect(mergeDaily(a, b)).toEqual(out);
      expect(mergeDaily(b, a)).toEqual(out);
    }
  });
  it('liczy się pierwszy wynik dnia, a zalogowanie nie skraca czasu', () => {
    store.setActive(store.GUEST);
    store.saveDailyElapsed(200, 40_000);
    store.enterAccount('a');
    expect(store.dailyElapsed(200)).toBe(40_000);
    expect(store.dailyElapsed(201)).toBe(0);
    store.completeDaily(200, 50_000);
    store.completeDaily(200, 4_000);
    store.saveDailyElapsed(200, 99);
    expect(store.dailyOf('a')).toEqual(r(200, 1, 50_000));
    expect(store.dailyElapsed(200)).toBe(0);
  });
  it('zapisuje dzień i czas w jednej liczbie i ładnie pokazuje czas', () => {
    const score = scoreOf(r(21183, 1, 83_456));
    expect(Number.isSafeInteger(score)).toBe(true);
    expect([dayOfScore(score), msOfScore(score)]).toEqual([21183, 83_456]);
    expect([formatTime(83_456, true), formatTime(5_000), formatTime(3_725_000), formatTime(83_456, true, '.')]).toEqual(['1:23,4', '0:05', '1:02:05', '1:23.4']);
  });
  it('układa ranking dnia od najkrótszego czasu', () => {
    const p = (uid: string, ms: number) => ({ uid, nick: uid, level: 3, score: scoreOf({ day: 100, ms }), streak: 2 });
    expect(rankTimes([p('a', 5000), p('b', 9000)], p('c', 7000), 50).map((x) => [x.uid, x.place])).toEqual([['a', 1], ['c', 2], ['b', 3]]);
    expect(rankTimes([p('a', 5000), p('b', 9000)], p('c', 99_000), 2)[2]).toMatchObject({ uid: 'c', place: null });
    expect([100, 101, 102].map((today) => streakOf(p('a', 5000), today))).toEqual([2, 2, 0]);
  });
});
