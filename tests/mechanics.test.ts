import { beforeEach, describe, expect, it, vi } from 'vitest';
import levels from '../levels/levels.json';
import { applyMove, createBoard, getMove, isLocked } from '../src/game/engine';
import { DEMOS, mechanicsOf, type Mechanic } from '../src/game/mechanics';
import type { LevelDef } from '../src/game/types';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { setItem: async () => {}, getItem: async () => null, removeItem: async () => {} } }));
vi.mock('../src/config', () => ({ GUEST_ENABLED: true }));
const store = await import('../src/state/store');

const all = levels as LevelDef[];
const at = (order: number) => all[order - 1];

describe('objaśnienia zasad', () => {
  beforeEach(() => {
    for (const id of ['a', 'b', store.GUEST]) store.forgetProfile(id);
  });
  it('pokazują się raz, także komuś, kto jest daleko za pierwszym poziomem z zasadą', () => {
    store.setActive('a');
    const level = all.slice(200).find((l) => l.labels && l.locks && l.hidden)!;
    expect(store.unknownMechanics(level)).toEqual(['hidden', 'label', 'lock']);
    store.learnMechanics(['hidden', 'label']);
    expect(store.unknownMechanics(level)).toEqual(['lock']);
    store.learnMechanics(['lock']);
    expect(store.unknownMechanics(level)).toEqual([]);
  });
  it('są osobne dla kont, a po zalogowaniu gość nie ogląda ich drugi raz', () => {
    store.setActive('a');
    store.learnMechanics(['label']);
    store.setActive('b');
    expect(store.unknownMechanics(at(51))).toEqual(['label']);
    store.setActive(store.GUEST);
    store.learnMechanics(['label']);
    store.enterAccount('b');
    expect(store.unknownMechanics(at(51))).toEqual([]);
  });
  it('zwykły poziom niczego nie objaśnia', () => {
    expect(mechanicsOf(at(1))).toEqual([]);
  });
  it('przykłady pokazują odmowę i działanie zasady', () => {
    const legal = (m: Mechanic) => {
      let board = createBoard(DEMOS[m].setup);
      const out = DEMOS[m].moves.map(([from, to]) => {
        const move = getMove(board, from, to);
        if (move) board = applyMove(board, move);
        return !!move;
      });
      return { out, board };
    };
    expect(legal('hidden').out).toEqual([true, true]);
    expect(legal('hidden').board.vials[0][0].hidden).toBe(false);
    expect(legal('label').out).toEqual([false, true, true, true]);
    expect(legal('lock').out).toEqual([false, true, true]);
    expect(isLocked(legal('lock').board, 2)).toBe(false);
  });
});
