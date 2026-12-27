import { THREE_STARS_RATIO, TWO_STARS_RATIO } from './config';
import type { Board, Cell, LevelDef, Move, Vial } from './types';

export function createBoard(level: Pick<LevelDef, 'capacity' | 'vials' | 'hidden'>): Board {
  return {
    capacity: level.capacity,
    vials: level.vials.map((text, i) =>
      revealTop(
        [...text].map((ch, j) => ({
          color: ch.charCodeAt(0) - 65,
          hidden: level.hidden?.[i]?.[j] === '1',
        })),
      ),
    ),
  };
}

function revealTop(vial: Vial): Vial {
  const top = vial[vial.length - 1];
  if (!top?.hidden) return vial;
  return [...vial.slice(0, -1), { ...top, hidden: false }];
}

/** Ile widocznych warstw tego samego koloru leży na wierzchu. */
export function topRun(vial: Vial): number {
  const top = vial[vial.length - 1];
  if (!top) return 0;
  let n = 0;
  for (let i = vial.length - 1; i >= 0; i--) {
    if (vial[i].color !== top.color || vial[i].hidden) break;
    n++;
  }
  return n;
}

/** Liczą się same kolory: pełna fiolka jest ukończona także wtedy, gdy jej spód był zakryty. */
export function isComplete(vial: Vial, capacity: number): boolean {
  return vial.length === capacity && vial.every((c) => c.color === vial[0].color);
}

export function getMove(board: Board, from: number, to: number): Move | null {
  if (from === to) return null;
  const src = board.vials[from];
  const dst = board.vials[to];
  if (!src?.length || !dst || isComplete(src, board.capacity)) return null;
  const color = src[src.length - 1].color;
  if (dst.length && dst[dst.length - 1].color !== color) return null;
  const count = Math.min(topRun(src), board.capacity - dst.length);
  return count > 0 ? { from, to, count, color } : null;
}

export function applyMove(board: Board, move: Move): Board {
  const vials = board.vials.slice();
  vials[move.from] = revealTop(vials[move.from].slice(0, -move.count));
  const poured: Cell[] = Array.from({ length: move.count }, () => ({
    color: move.color,
    hidden: false,
  }));
  const filled = [...vials[move.to], ...poured];
  vials[move.to] = isComplete(filled, board.capacity)
    ? filled.map((c) => ({ ...c, hidden: false }))
    : filled;
  return { ...board, vials };
}

export function addEmptyVial(board: Board): Board {
  return { ...board, vials: [...board.vials, []] };
}

export function isWon(board: Board): boolean {
  return board.vials.every((v) => v.length === 0 || isComplete(v, board.capacity));
}

/** Przelanie całej jednokolorowej fiolki do pustej niczego nie zmienia, więc go nie liczymy. */
export function hasUsefulMove(board: Board): boolean {
  return board.vials.some((src, from) =>
    board.vials.some((dst, to) => {
      const move = getMove(board, from, to);
      return move !== null && !(dst.length === 0 && move.count === src.length);
    }),
  );
}

export function starsFor(moves: number, par: number): 1 | 2 | 3 {
  if (moves <= Math.ceil(par * THREE_STARS_RATIO)) return 3;
  if (moves <= Math.ceil(par * TWO_STARS_RATIO)) return 2;
  return 1;
}
