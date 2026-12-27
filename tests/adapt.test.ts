import { describe, expect, it } from 'vitest';
import { afterFail, afterWin, newSkill, startLevel, trackFor, withLayout, type Skill } from '../src/game/adapt';
import type { LevelDef } from '../src/game/types';

const win = (s: Skill, order: number, moves = 10) => afterWin(startLevel(s, order), moves, 10, 14);
const fail = (s: Skill, order: number, times: number) => {
  for (let i = 0; i < times; i++) s = afterFail(s, order);
  return s;
};

describe('dopasowanie do gracza', () => {
  it('podnosi trudność po trzech pewnych wygranych', () => {
    let s = win(win(newSkill, 4), 5, 12);
    expect(s.track).toBe(0);
    s = win(s, 6);
    expect([s.track, trackFor(s, 7)]).toEqual([1, 1]);
    expect(win(win(win(s, 7), 8), 9).track).toBe(1);
  });
  it('nie podnosi, gdy wygrana była na styk albo po przegranej', () => {
    expect(win(win(win(newSkill, 4), 5, 13), 6).track).toBe(0);
    expect(win(win(win(fail(newSkill, 4, 1), 4), 5), 6).track).toBe(0);
  });
  it('obniża od następnego poziomu po trzech przegranych', () => {
    const s = fail(newSkill, 8, 3);
    expect(trackFor(s, 8)).toBe(0);
    expect(trackFor(win(s, 8), 9)).toBe(-1);
  });
  it('po pięciu przegranych daje lżejszy układ tego samego poziomu', () => {
    expect(trackFor(fail(newSkill, 8, 4), 8)).toBe(0);
    expect(trackFor(fail(newSkill, 8, 5), 8)).toBe(-1);
  });
  it('rozpoczęty poziom nie zmienia układu', () => {
    const s = startLevel({ ...newSkill, track: 1 }, 8);
    expect(trackFor({ ...s, track: 0 }, 8)).toBe(1);
  });
  it('nie przenosi zakrytych warstw do układu, który ich nie ma', () => {
    const level: LevelDef = { id: 'a', order: 1, difficulty: 'easy', capacity: 2, vials: ['AB', 'BA', ''], hidden: ['10', '10', ''], par: 3,
      easier: { id: 'b', capacity: 2, vials: ['AA', ''], par: 1 } };
    expect(withLayout(level, -1)).toMatchObject({ id: 'b', order: 1, par: 1, hidden: undefined });
    expect(withLayout(level, 1).id).toBe('a');
  });
});
