import { describe, expect, it } from 'vitest';
import list from '../levels/daily.json';
import type { DailyLevel } from '../src/game/daily';
import { applyMove, createBoard, getMove, isWon } from '../src/game/engine';
import { playableMoves } from '../src/game/generator';
import { solve } from '../src/game/solver';

const PARTS = 3;

/** Wyzwania dzielimy na pliki testów, bo vitest uruchamia pliki równolegle. "Co do ruchu" ma osobny test. */
export function playDaily(part: number) {
  const mine = (list as DailyLevel[]).filter((l) => l.mode !== 'exact').filter((_, i) => i % PARTS === part - 1);
  describe(`wyzwania, część ${part} z ${PARTS}`, () => {
    it.each(mine.map((l) => [l.id, l] as const))('%s da się rozwiązać w limicie bez pomocy', (_, level) => {
      let board = createBoard(level);
      const moves = playableMoves(level, solve(level.vials, level.capacity, 600, level)!);
      for (const [f, t] of moves) board = applyMove(board, getMove(board, f, t)!);
      expect(isWon(board)).toBe(true);
      expect(moves.length).toBeLessThanOrEqual(level.limit);
    });
  });
}
