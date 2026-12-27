import { describe, expect, it } from 'vitest';
import levels from '../levels/levels.json';
import { layoutsOf } from '../src/game/adapt';
import { applyMove, createBoard, getMove, isWon } from '../src/game/engine';
import { playableMoves } from '../src/game/generator';
import { solve } from '../src/game/solver';
import type { LevelDef } from '../src/game/types';

const base = levels as LevelDef[];
const all = base.flatMap(layoutsOf);

describe('poziomy w grze', () => {
  it('mają unikalne identyfikatory i ciągłą numerację', () => {
    expect(new Set(all.map((l) => l.id)).size).toBe(all.length);
    expect(base.map((l) => l.order)).toEqual(base.map((_, i) => i + 1));
  });
  it.each(all.map((l) => [l.id, l] as const))('układ %s da się ukończyć w grze', (_, level) => {
    let board = createBoard(level);
    const solution = solve(level.vials, level.capacity, 600);
    const moves = playableMoves(level, solution!);
    for (const [f, t] of moves) board = applyMove(board, getMove(board, f, t)!);
    expect(isWon(board)).toBe(true);
    expect(moves.length).toBe(level.par);
  });
});
