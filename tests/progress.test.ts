import { describe, expect, it } from 'vitest';
import levels from '../levels/levels.json';
import { isLevelList } from '../src/game/levelCheck';
import { decodeResults, encodeResults, mergeProgress, sameProgress, type Progress } from '../src/game/progress';
import { BATCH_MS, waitBeforeSync } from '../src/state/syncSchedule';

const a: Progress = { unlocked: 5, results: { 'l1-aa': { stars: 3, moves: 9 }, 'l2-bb': { stars: 1, moves: 30 } } };
const b: Progress = { unlocked: 3, results: { 'l2-bb': { stars: 2, moves: 20 }, 'l3-cc': { stars: 1, moves: 7 } } };

describe('postęp', () => {
  it('łączy najlepsze wyniki, niezależnie od kolejności', () => {
    const m = mergeProgress(a, b);
    expect(m.unlocked).toBe(5);
    expect(m.results['l2-bb']).toEqual({ stars: 2, moves: 20 });
    expect(Object.keys(m.results)).toHaveLength(3);
    expect(sameProgress(m, mergeProgress(b, a))).toBe(true);
  });
  it('zapis i odczyt dają to samo', () => {
    expect(decodeResults(encodeResults(a.results))).toEqual(a.results);
    expect(decodeResults('')).toEqual({});
  });
  it('ukończona cała gra mieści się w limicie reguł bazy', () => {
    const all = Object.fromEntries(levels.map((l) => [l.id, { stars: 3 as const, moves: 99999 }]));
    expect(encodeResults(all).length).toBeLessThan(100_000 / 10);
    for (const l of levels) expect(l.id).toMatch(/^[a-z0-9-]{1,24}$/);
  });
});

describe('kiedy się synchronizować', () => {
  const now = 1e12;
  const idle = { lastWrite: 0, failures: 0, lastFailure: 0 };
  it('zbiera wyniki, ale przy wyjściu z gry wysyła od razu', () => {
    expect(waitBeforeSync(idle, now, false)).toBe(BATCH_MS);
    expect(waitBeforeSync(idle, now, true)).toBe(0);
  });
  it('pilnuje minuty między zapisami także przy wyjściu', () => {
    expect(waitBeforeSync({ ...idle, lastWrite: now - 10_000 }, now, true)).toBe(55_000);
  });
  it('po błędach czeka coraz dłużej, najwyżej godzinę', () => {
    const wait = (failures: number) => waitBeforeSync({ lastWrite: 0, failures, lastFailure: now }, now, true);
    expect([wait(1), wait(2), wait(3), wait(20)]).toEqual([60_000, 120_000, 240_000, 3_600_000]);
  });
});

describe('pobrane poziomy', () => {
  it('przyjmuje prawdziwą listę, a odrzuca uszkodzoną', () => {
    expect(isLevelList(levels)).toBe(true);
    const [first, ...rest] = levels;
    expect(isLevelList([])).toBe(false);
    expect(isLevelList({ levels })).toBe(false);
    expect(isLevelList(rest)).toBe(false);
    expect(isLevelList([{ ...first, vials: ['AAAB', 'ABB', '', ''] }, ...rest])).toBe(false);
    expect(isLevelList([{ ...first, capacity: 400 }, ...rest])).toBe(false);
  });
});
