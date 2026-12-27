import { applyMove, createBoard, getMove } from './engine';
import { winRate } from './player';
import { pourText, solve, type Solution } from './solver';
import type { Difficulty, Layout, LevelDef, Track } from './types';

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

/** Jaką część prób ma wygrywać gracz bez planu, od lżejszego do trudniejszego układu. */
export const TARGETS: Record<Difficulty, Record<Track, number>> = {
  easy: { [-1]: 0.85, 0: 0.6, 1: 0.4 },
  medium: { [-1]: 0.6, 0: 0.3, 1: 0.15 },
  hard: { [-1]: 0.3, 0: 0.1, 1: 0.04 },
  expert: { [-1]: 0.12, 0: 0.02, 1: 0.005 },
};

interface Candidate {
  level: LevelDef;
  spec: LevelSpec;
  rate: number;
}

const distance = (rate: number, target: number) => Math.abs(Math.log((rate + 0.01) / (target + 0.01)));

/** Losuje rozwiązywalne układy i mierzy ich trudność. Na zmianę korzysta z podanych opisów. */
function candidates(specs: LevelSpec[], count: number, rand: () => number): Candidate[] {
  const pool: Candidate[] = [];
  for (let tries = 0; pool.length < count && tries < count * 12; tries++) {
    const spec = specs[tries % specs.length];
    const vials = deal(spec, rand);
    if (vials.some((v) => new Set(v).size === 1)) continue;
    const level = describe(spec, [...vials, ...Array<string>(spec.empty).fill('')], 60);
    if (level) pool.push({ level, spec, rate: winRate(level, rand, 80) });
  }
  if (!pool.length) throw new Error(`Poziom ${specs[0].order}: brak rozwiązywalnego układu`);
  return pool;
}

/** Kilku najbliższym kandydatom liczy dokładny par i trudność, a potem wybiera najlepszego z pasujących. */
function closest(pool: Candidate[], target: number, rand: () => number, fits = (_: Candidate) => true): Candidate | undefined {
  const best = [...pool].sort((a, b) => distance(a.rate, target) - distance(b.rate, target)).slice(0, 5);
  const exact = best.map(({ spec, level }) => {
    const final = finalizeLevel(spec, level.vials);
    return { spec, level: final, rate: winRate(final, rand, 800) };
  });
  return exact.filter(fits).sort((a, b) => distance(a.rate, target) - distance(b.rate, target))[0];
}

/** Tworzy jeden układ o trudności pasującej do opisu. */
export function generateLevel(spec: LevelSpec, count = 16): LevelDef {
  const rand = rng(`${spec.seed}:${spec.order}`);
  return closest(candidates([spec], count, rand), TARGETS[spec.difficulty][0], rand)!.level;
}

/** Tworzy poziom w trzech układach: zwykłym, lżejszym i trudniejszym. */
export function generateTracks(specs: LevelSpec[], count: number): LevelDef {
  const { seed, order, difficulty } = specs[0];
  const rand = rng(`${seed}:${order}`);
  const pool = candidates(specs, count, rand);
  const targets = TARGETS[difficulty];
  const normal = closest(pool, targets[0], rand)!;
  if (specs.length === 1) return normal.level;
  const others = pool.filter((c) => c.level.id !== normal.level.id);
  const pick = (track: Track, fits: (c: Candidate) => boolean): Layout | undefined => {
    const found = closest(others, targets[track], rand, fits);
    if (!found) return undefined;
    const { id, capacity, vials, hidden, par } = found.level;
    return { id, capacity, vials, ...(hidden ? { hidden } : {}), par };
  };
  const easier = pick(-1, (c) => c.rate > normal.rate);
  const harder = pick(1, (c) => c.rate < normal.rate);
  return { ...normal.level, ...(easier ? { easier } : {}), ...(harder ? { harder } : {}) };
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
  const level = describe(spec, vials, 600);
  if (!level) throw new Error('Solver nie znalazł rozwiązania tego układu');
  return level;
}

function describe(
  spec: Pick<LevelSpec, 'order' | 'difficulty' | 'capacity' | 'hidden'>,
  vials: string[],
  beam: number,
): LevelDef | null {
  const solution = solve(vials, spec.capacity, beam);
  if (!solution) return null;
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
