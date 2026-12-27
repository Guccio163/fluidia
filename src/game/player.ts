import { moveLimit } from './config';
import { applyMove, createBoard, getMove, isComplete, isPointless, isWon } from './engine';
import type { LevelDef, Move } from './types';

/**
 * Jak często poziom przejdzie gracz, który niczego nie planuje (0..1). Miara trudności.
 * Najchętniej przelewa na ten sam kolor, nie odwraca ostatniego ruchu i nie używa pomocy.
 */
export function winRate(level: LevelDef, rand: () => number, tries: number): number {
  const limit = moveLimit(level);
  let wins = 0;
  for (let t = 0; t < tries; t++) {
    let board = createBoard(level);
    let last: Move | null = null;
    for (let n = 0; n <= limit; n++) {
      if (isWon(board)) {
        wins++;
        break;
      }
      const matching: Move[] = [];
      const toEmpty: Move[] = [];
      board.vials.forEach((from, i) => {
        if (!from.length || isComplete(from, board.capacity)) return;
        board.vials.forEach((to, j) => {
          const move = getMove(board, i, j);
          if (!move || (last?.from === j && last.to === i)) return;
          if (to.length) matching.push(move);
          else if (!isPointless(board, move)) toEmpty.push(move);
        });
      });
      const options = matching.length && (!toEmpty.length || rand() < 0.85) ? matching : toEmpty;
      if (!options.length) break;
      last = options[Math.floor(rand() * options.length)];
      board = applyMove(board, last);
    }
  }
  return wins / tries;
}
