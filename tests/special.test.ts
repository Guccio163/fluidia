import { describe, expect, it } from 'vitest';
import levels from '../levels/levels.json';
import { layoutsOf, withLayout } from '../src/game/adapt';
import { LEVEL_COUNT } from '../src/game/curve';
import { isLevelList } from '../src/game/levelCheck';
import type { LevelDef } from '../src/game/types';

const all = levels as LevelDef[];

describe('lista poziomów', () => {
  it('ma unikalne identyfikatory i ciągłą numerację', () => {
    const layouts = all.flatMap(layoutsOf);
    expect(new Set(layouts.map((l) => l.id)).size).toBe(layouts.length);
    expect(all.map((l) => l.order)).toEqual(all.map((_, i) => i + 1));
  });
});

describe('poziomy specjalne', () => {
  it('jest ich 300, a nowości zaczynają się od 50. poziomu', () => {
    expect(all.length).toBe(LEVEL_COUNT);
    expect(isLevelList(all)).toBe(true);
    const before = all.slice(0, 49).flatMap(layoutsOf);
    expect(before.some((l) => l.labels || l.locks)).toBe(false);
    expect(all.filter((l) => l.finale).map((l) => l.order)).toEqual([50, 75, 100, 125, 150, 175, 200, 225, 250, 275, 300]);
    expect(all.find((l) => l.labels)?.order).toBe(51);
    expect(all.find((l) => l.locks)?.order).toBe(76);
  });
  it('inny układ nie dziedziczy etykiet ani kłódek zwykłego', () => {
    for (const level of all)
      for (const track of [-1, 1] as const) {
        const layout = track < 0 ? level.easier : level.harder;
        if (!layout) continue;
        expect(withLayout(level, track).labels).toEqual(layout.labels);
        expect(withLayout(level, track).locks).toEqual(layout.locks);
      }
  });
  it('odrzuca zepsute etykiety i kłódki', () => {
    const one = { ...all[0] };
    expect(isLevelList([one])).toBe(true);
    expect(isLevelList([{ ...one, labels: ['A'] }])).toBe(false);
    expect(isLevelList([{ ...one, locks: one.vials.map(() => 'Z') }])).toBe(false);
  });
});
