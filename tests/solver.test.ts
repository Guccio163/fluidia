import { describe, expect, it } from 'vitest';
import { applyMove, createBoard, getMove, isWon } from '../src/game/engine';
import { finalizeLevel, generateLevel, playableMoves } from '../src/game/generator';
import { lowerBound, solve } from '../src/game/solver';

describe('solver', () => {
  it('znajduje najkrótsze rozwiązanie prostego układu', () => {
    const s = solve(['ABAB', 'BABA', '', ''], 4)!;
    expect(s.moves.length).toBeGreaterThanOrEqual(lowerBound(['ABAB', 'BABA', '', '']));
  });
  it('zgłasza brak rozwiązania', () => {
    expect(solve(['ABAB', 'BABA'], 4)).toBeNull();
  });
  it('rozwiązanie działa w silniku gry', () => {
    const level = generateLevel(
      { order: 1, difficulty: 'hard', colors: 6, capacity: 6, empty: 2, hidden: 'half', seed: 't' }, 4);
    let b = createBoard(level);
    const moves = playableMoves(level, solve(level.vials, level.capacity, 600)!);
    expect(moves.length).toBe(level.par);
    for (const [f, t] of moves) b = applyMove(b, getMove(b, f, t)!);
    expect(level.hidden).toBeDefined();
    expect(isWon(b)).toBe(true);
  });
  it('generator jest powtarzalny', () => {
    const spec = { order: 3, difficulty: 'easy', colors: 4, capacity: 4, empty: 2, hidden: 'none', seed: 's' } as const;
    expect(generateLevel(spec, 4)).toEqual(generateLevel(spec, 4));
  });
  it('odrzuca zły ręczny układ', () => {
    const spec = { order: 1, difficulty: 'easy', capacity: 4, hidden: 'none' } as const;
    expect(() => finalizeLevel(spec, ['AAB', 'B', ''])).toThrow();
  });
});
