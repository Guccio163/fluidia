import { applyMove, createBoard, getMove } from './engine';
import { winRate } from './player';
import { pourText, solve, type Solution } from './solver';
import type { Difficulty, Layout, LevelDef, Setup, Track } from './types';

export type HiddenMode = 'none' | 'half' | 'all';

export interface LevelSpec {
  order: number;
  difficulty: Difficulty;
  colors: number;
  capacity: number;
  empty: number;
  hidden: HiddenMode;
  /** Ile dodatkowych pustych fiolek ma etykietę. */
  labels?: number;
  /** Zamknięta fiolka: pusta albo jedna z napełnionych. */
  lock?: 'empty' | 'full';
  /** Tyle napełnionych fiolek ma kłódki, każda w innym kolorze. */
  chain?: number;
  /** Układ zaczyna się od wzoru o tym numerze zamiast losowego rozdania. */
  picture?: number;
  finale?: number;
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

export function levelId(order: number, { capacity, vials, hidden, labels, locks }: Setup): string {
  const parts = [capacity, ...vials, ...(hidden ?? [])];
  if (labels) parts.push('etykiety', ...labels);
  if (locks) parts.push('klodki', ...locks);
  return `l${order}-${hashId(parts.join('|'))}`;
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

/** Kolory w kolejności tęczy, żeby wzory były czytelne. */
const RAINBOW = 'AFCDHBEGIJKL';

/** Wzór z równą liczbą każdego koloru albo null, gdy nie pasuje do wymiarów. */
function drawPattern(spec: LevelSpec, rand: () => number): string[] | null {
  const { colors: n, capacity: c } = spec;
  const hue = (i: number) => RAINBOW[((i % n) + n) % n];
  const build = (at: (vial: number, layer: number) => number) =>
    Array.from({ length: n }, (_, v) => Array.from({ length: c }, (__, k) => hue(at(v, k))).join(''));
  const shift = Math.floor(rand() * n);
  // Motyw: ten sam rytm kolorów w każdej fiolce, przesunięty o jeden kolor. Daje schody, fale i zygzaki.
  const motif = [0];
  while (motif.length < c) {
    const next = Math.floor(rand() * Math.min(n, 5));
    if (next !== motif[motif.length - 1]) motif.push(next);
  }
  switch (spec.picture! % 4) {
    case 0: // pasy: każdy blok fiolek ma te same rzędy kolorów
      return n % c ? null : build((v, k) => Math.floor(v / c) * c + k + shift);
    case 1: // szachownica
      return n % 2 || c % 2 ? null : build((v, k) => v - (v % 2) + ((v + k) % 2) + shift * 2);
    case 2: // lustro
      return n % 2 || c % 4 ? null : build((v, k) => v - (v % 2) + ((v + [0, 1, 1, 0][k % 4]) % 2) + shift * 2);
    default:
      return build((v, k) => v + motif[k] + shift);
  }
}

/** Czysty wzór rozwiązuje się sam, więc zamieniamy w nim kilka warstw. Rysunek nadal widać. */
function drawPicture(spec: LevelSpec, rand: () => number): string[] | null {
  const vials = drawPattern(spec, rand)?.map((v) => [...v]);
  if (!vials) return null;
  const spot = () => [Math.floor(rand() * vials.length), Math.floor(rand() * spec.capacity)] as const;
  for (let swaps = 2 + Math.floor(rand() * 4); swaps > 0; swaps--) {
    const [a, i] = spot();
    const [b, j] = spot();
    [vials[a][i], vials[b][j]] = [vials[b][j], vials[a][i]];
  }
  return vials.map((v) => v.join(''));
}

function pickIndex<T>(list: T[], fits: (x: T) => boolean, rand: () => number): number {
  const free = list.flatMap((x, i) => (fits(x) ? [i] : []));
  return free[Math.floor(rand() * free.length)];
}

/** Rozdaje kolory i dokłada puste fiolki, etykiety oraz kłódki. */
export function compose(spec: LevelSpec, rand: () => number): Setup | null {
  const filled = spec.picture !== undefined ? drawPicture(spec, rand) : deal(spec, rand);
  if (!filled || filled.some((v) => new Set(v).size === 1)) return null;
  const letters = filled.map((_, i) => String.fromCharCode(65 + i));
  const used = spec.picture !== undefined ? [...new Set(filled.join(''))] : letters;
  const pick = (from: string[]) => from[Math.floor(rand() * from.length)];
  const vials = [...filled, ...Array<string>(spec.empty).fill('')];
  const labels = vials.map(() => '');
  const locks = vials.map(() => '');
  const add = (label: string, lock: string) => {
    vials.push('');
    labels.push(label);
    locks.push(lock);
  };
  for (let i = 0; i < (spec.labels ?? 0); i++) add(pick(used.filter((c) => !labels.includes(c))), '');
  if (spec.lock === 'empty') add('', pick(used));
  if (spec.lock === 'full') {
    const at = Math.floor(rand() * filled.length);
    const keys = used.filter((c) => !filled[at].includes(c));
    if (!keys.length) return null;
    locks[at] = pick(keys);
  }
  for (let i = 0; i < (spec.chain ?? 0); i++) {
    const at = pickIndex(locks.slice(0, filled.length), (l) => !l, rand);
    const keys = used.filter((c) => !filled[at].includes(c) && !locks.includes(c));
    if (!keys.length) return null;
    locks[at] = pick(keys);
  }
  const hidden = hiddenMask(vials, spec.hidden);
  return {
    capacity: spec.capacity,
    vials,
    ...(hidden ? { hidden } : {}),
    ...(spec.labels ? { labels } : {}),
    ...(spec.lock || spec.chain ? { locks } : {}),
  };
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
    const setup = compose(spec, rand);
    const level = setup && describe(spec, setup, 60);
    if (level && !pool.some((c) => c.level.id === level.id)) pool.push({ level, spec, rate: winRate(level, rand, 80) });
  }
  if (!pool.length) throw new Error(`Poziom ${specs[0].order}: brak rozwiązywalnego układu`);
  return pool;
}

/** Kilku najbliższym kandydatom liczy dokładny par i trudność, a potem wybiera najlepszego z pasujących. */
function closest(pool: Candidate[], target: number, rand: () => number, fits = (_: Candidate) => true): Candidate | undefined {
  const best = [...pool].sort((a, b) => distance(a.rate, target) - distance(b.rate, target)).slice(0, 5);
  const exact = best.map(({ spec, level }) => {
    const final = finalizeLevel(spec, level);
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
    const { order: _, difficulty: __, finale: ___, ...layout } = found.level;
    return layout;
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
  level: Setup,
  solution: Solution,
): [number, number][] {
  const out: [number, number][] = [];
  let board = createBoard(level);
  let text = level.vials;
  for (const [from, to] of solution.moves) {
    text = pourText(text, from, to, level.capacity, level)!;
    while (board.vials[from].length > text[from].length) {
      const move = getMove(board, from, to);
      if (!move) throw new Error('Rozwiązanie solvera nie zgadza się z silnikiem gry');
      board = applyMove(board, move);
      out.push([from, to]);
    }
  }
  return out;
}

type Heading = Pick<LevelSpec, 'order' | 'difficulty' | 'finale'>;

/** Sprawdza układ dokładniejszym solverem i nadaje mu identyfikator oraz par. */
export function finalizeLevel(spec: Heading, setup: Setup): LevelDef {
  const { vials, capacity } = setup;
  const counts = new Map<string, number>();
  for (const ch of vials.join('')) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  for (const [color, n] of counts)
    if (n !== capacity) throw new Error(`Kolor ${color} ma ${n} warstw, a powinien mieć ${capacity}`);
  if (vials.some((v) => v.length > capacity)) throw new Error('Fiolka jest przepełniona');
  const level = describe(spec, setup, 600);
  if (!level) throw new Error('Solver nie znalazł rozwiązania tego układu');
  return level;
}

function describe({ order, difficulty, finale }: Heading, setup: Setup, beam: number): LevelDef | null {
  const { capacity, vials, hidden, labels, locks } = setup;
  const solution = solve(vials, capacity, beam, setup);
  if (!solution) return null;
  return {
    id: levelId(order, setup),
    order,
    difficulty,
    capacity,
    vials,
    ...(hidden ? { hidden } : {}),
    ...(labels ? { labels } : {}),
    ...(locks ? { locks } : {}),
    ...(finale ? { finale } : {}),
    par: playableMoves(setup, solution).length,
  };
}
