import { describe, expect, it } from 'vitest';
import levels from '../levels/levels.json';
import { isLevelList } from '../src/game/levelCheck';
import { mergeProgress, sameProgress } from '../src/game/progress';
import { BATCH_MS, waitBeforeSync } from '../src/state/syncSchedule';

describe('postęp', () => {
  it('nigdy się nie cofa, niezależnie od kolejności łączenia', () => {
    expect(mergeProgress({ unlocked: 5 }, { unlocked: 3 })).toEqual({ unlocked: 5 });
    expect(mergeProgress({ unlocked: 3 }, { unlocked: 5 })).toEqual({ unlocked: 5 });
    expect(sameProgress({ unlocked: 3 }, { unlocked: 5 })).toBe(false);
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
