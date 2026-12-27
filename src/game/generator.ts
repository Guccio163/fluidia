import { applyMove, createBoard, getMove } from './engine';
import { lowerBound, pourText, solve, stuckRate, type Solution } from './solver';
import type { Difficulty, LevelDef } from './types';

export type HiddenMode = 'none' | 'half' | 'all';

export interface LevelSpec {
  order: number;
  difficulty: Difficulty;
  colors: number;
  capacity: number;
  empty: number;
  hidden: HiddenMode;
  seed: string;
}

export function rng(seed: string): () => number {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashId(text: string): string {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

export function levelId(order: number, capacity: number, vials: string[], hidden?: string[]): string {
  return `l${order}-${hashId([capacity, ...vials, ...(hidden ?? [])].join('|'))}`;
}

function deal(spec: LevelSpec, rand: () => number): string[] {
  const units: string[] = [];
  for (let c = 0; c < spec.colors; c++)
    for (let k = 0; k < spec.capacity; k++) units.push(String.fromCharCode(65 + c));
  for (let i = units.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [units[i], units[j]] = [units[j], units[i]];
  }
  const vials: string[] = [];
  for (let v = 0; v < spec.colors; v++)
    vials.push(units.slice(v * spec.capacity, (v + 1) * spec.capacity).join(''));
  return vials;
}

export function hiddenMask(vials: string[], mode: HiddenMode): string[] | undefined {
  if (mode === 'none') return undefined;
  return vials.map((v) => {
    const n = mode === 'all' ? v.length - 1 : Math.floor(v.length / 2);
    return [...v].map((_, i) => (i < n ? '1' : '0')).join('');
  });
}

const QUANTILE: Record<Difficulty, number> = { easy: 0.1, medium: 0.45, hard: 0.75, expert: 0.95 };

/** Losuje kandydatów, odrzuca nierozwiązywalne i wybiera układ o pasującej trudności. */
export function generateLevel(spec: LevelSpec, candidates = 16): LevelDef {
  const rand = rng(`${spec.seed}:${spec.order}`);
  const pool: { vials: string[]; score: number }[] = [];
  for (let tries = 0; pool.length < candidates && tries < candidates * 12; tries++) {
    const vials = deal(spec, rand);
    if (vials.some((v) => new Set(v).size === 1)) continue;
    const all = [...vials, ...Array<string>(spec.empty).fill('')];
    const solution = solve(all, spec.capacity, 60);
    if (!solution) continue;
    const detour = solution.moves.length - lowerBound(all);
    pool.push({
      vials: all,
      score: stuckRate(all, spec.capacity, rand) * 10 + detour * 0.5 + solution.moves.length * 0.1,
    });
  }
  if (!pool.length) throw new Error(`Poziom ${spec.order}: brak rozwiązywalnego układu`);
  pool.sort((a, b) => a.score - b.score);
  const { vials } = pool[Math.round(QUANTILE[spec.difficulty] * (pool.length - 1))];
  return finalizeLevel(spec, vials);
}

/**
 * Przekłada rozwiązanie na ruchy gracza. Zakryta warstwa tego samego koloru odkrywa się
 * dopiero po przelaniu tej nad nią, więc jeden ruch solvera bywa kilkoma ruchami w grze.
 */
export function playableMoves(
  level: Pick<LevelDef, 'capacity' | 'vials' | 'hidden'>,
  solution: Solution,
): [number, number][] {
  const out: [number, number][] = [];
  let board = createBoard(level);
  let text = level.vials;
  for (const [from, to] of solution.moves) {
    text = pourText(text, from, to, level.capacity)!;
    while (board.vials[from].length > text[from].length) {
      const move = getMove(board, from, to);
      if (!move) throw new Error('Rozwiązanie solvera nie zgadza się z silnikiem gry');
      board = applyMove(board, move);
      out.push([from, to]);
    }
  }
  return out;
}

/** Sprawdza układ dokładniejszym solverem i nadaje mu identyfikator oraz par. */
export function finalizeLevel(
  spec: Pick<LevelSpec, 'order' | 'difficulty' | 'capacity' | 'hidden'>,
  vials: string[],
): LevelDef {
  const counts = new Map<string, number>();
  for (const ch of vials.join('')) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const [color, n] of counts)
    if (n !== spec.capacity) throw new Error(`Kolor ${color} ma ${n} warstw, a powinien mieć ${spec.capacity}`);
  if (vials.some((v) => v.length > spec.capacity)) throw new Error('Fiolka jest przepełniona');
  const solution = solve(vials, spec.capacity, 600);
  if (!solution) throw new Error('Solver nie znalazł rozwiązania tego układu');
  const hidden = hiddenMask(vials, spec.hidden);
  return {
    id: levelId(spec.order, spec.capacity, vials, hidden),
    order: spec.order,
    difficulty: spec.difficulty,
    capacity: spec.capacity,
    vials,
    ...(hidden ? { hidden } : {}),
    par: playableMoves({ capacity: spec.capacity, vials, hidden }, solution).length,
  };
}
