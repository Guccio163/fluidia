import type { Board, Cell, Move, Setup, Vial } from './types';

const colorsOf = (letters: string[] = []) => letters.map((l) => (l ? l.charCodeAt(0) - 65 : null));

export function createBoard(level: Setup): Board {
  return {
    labels: colorsOf(level.labels),
    locks: colorsOf(level.locks),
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

/** Kłódka wynika z planszy, więc cofnięcie ruchu samo ją z powrotem zamyka. */
export function isLocked(board: Board, index: number): boolean {
  const key = board.locks[index] ?? null;
  return key !== null && !board.vials.some((v) => v[0]?.color === key && isComplete(v, board.capacity));
}

export function getMove(board: Board, from: number, to: number): Move | null {
  if (from === to) return null;
  const src = board.vials[from];
  const dst = board.vials[to];
  if (!src?.length || !dst || isComplete(src, board.capacity)) return null;
  const color = src[src.length - 1].color;
  if (dst.length && dst[dst.length - 1].color !== color) return null;
  const label = board.labels[to] ?? null;
  if (label !== null && label !== color) return null;
  if (isLocked(board, from) || isLocked(board, to)) return null;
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

/**
 * Przelanie całej jednokolorowej fiolki do pustej niczego nie zmienia.
 * Wyjątek: przelanie do fiolki z etykietą zwalnia zwykłą fiolkę.
 */
export function isPointless(board: Board, move: Move): boolean {
  if (board.vials[move.to].length || move.count < board.vials[move.from].length) return false;
  return (board.labels[move.to] ?? null) === null || (board.labels[move.from] ?? null) !== null;
}

export function hasUsefulMove(board: Board): boolean {
  return board.vials.some((_, from) =>
    board.vials.some((__, to) => {
      const move = getMove(board, from, to);
      return move !== null && !isPointless(board, move);
    }),
  );
}
