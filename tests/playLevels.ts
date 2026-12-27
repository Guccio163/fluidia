import { describe, expect, it } from 'vitest';
import levels from '../levels/levels.json';
import { layoutsOf } from '../src/game/adapt';
import { applyMove, createBoard, getMove, isWon } from '../src/game/engine';
import { playableMoves } from '../src/game/generator';
import { solve } from '../src/game/solver';
import type { LevelDef } from '../src/game/types';

const PARTS = 5;

/** Układy dzielimy na pliki testów, bo vitest uruchamia pliki równolegle. */
export function playLevels(part: number) {
  const mine = (levels as LevelDef[]).flatMap(layoutsOf).filter((_, i) => i % PARTS === part - 1);
  describe(`poziomy w grze, część ${part} z ${PARTS}`, () => {
    it.each(mine.map((l) => [l.id, l] as const))('układ %s da się ukończyć w grze', (_, level) => {
      let board = createBoard(level);
      const moves = playableMoves(level, solve(level.vials, level.capacity, 600, level)!);
      for (const [f, t] of moves) board = applyMove(board, getMove(board, f, t)!);
      expect(isWon(board)).toBe(true);
      expect(moves.length).toBe(level.par);
    });
  });
}
