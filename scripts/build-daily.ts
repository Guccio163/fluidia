/** Tworzy wyzwanie na każdy dzień i zapisuje levels/daily.json. Podany jeden numer części liczy tylko ją. */
import { execFile } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { FIRST_DAY, LAST_DAY, MODES, type DailyLevel, type Mode } from '../src/game/daily';
import { compose, finalizeLevel, rng, type LevelSpec } from '../src/game/generator';
import { winRate } from '../src/game/player';
import { shortest, solve } from '../src/game/solver';
import type { LevelDef } from '../src/game/types';

const SEED = 'wyzwania-1';
type Size = Pick<LevelSpec, 'colors' | 'capacity' | 'empty'> & Partial<Pick<LevelSpec, 'hidden' | 'labels' | 'lock' | 'chain'>>;

interface Recipe {
  sizes: Size[];
  /** Zapas ruchów ponad znalezione rozwiązanie. */
  margin: number;
  /** Jaką część prób ma wygrywać gracz bez planu. */
  target: number;
}

const RECIPES: Record<Mode, Recipe> = {
  tight: { margin: 0.3, target: 0.02, sizes: [[5, 4], [6, 4], [5, 5], [7, 4]].map(([colors, capacity]) => ({ colors, capacity, empty: 1 })) },
  exact: { margin: 0.3, target: 0.06, sizes: [[6, 4], [7, 4], [8, 4], [6, 5]].map(([colors, capacity]) => ({ colors, capacity, empty: 2 })) },
  noUndo: { margin: 0.35, target: 0.03, sizes: [[8, 4], [9, 4], [7, 5], [6, 6]].map(([colors, capacity]) => ({ colors, capacity, empty: 2 })) },
  dark: { margin: 0.5, target: 0.04, sizes: [[7, 4], [8, 4], [9, 4], [7, 5]].map(([colors, capacity]) => ({ colors, capacity, empty: 2, hidden: 'all' as const })) },
  locks: { margin: 0.35, target: 0.02, sizes: [[7, 4, 2], [8, 4, 3], [9, 4, 3], [7, 5, 2]].map(([colors, capacity, chain]) => ({ colors, capacity, chain, empty: 2 })) },
  badges: { margin: 0.35, target: 0.02, sizes: [[6, 4, 2], [7, 4, 3], [8, 4, 3], [6, 5, 3]].map(([colors, capacity, labels]) => ({ colors, capacity, labels, empty: 0 })) },
  giant: { margin: 0.25, target: 0.015, sizes: [[11, 4], [12, 4], [8, 8], [7, 10], [9, 6]].map(([colors, capacity]) => ({ colors, capacity, empty: 2 })) },
};

/** W każdym tygodniu każdy motyw jest raz, w losowej kolejności i nigdy dwa dni z rzędu. */
export function modeOn(day: number): Mode {
  const shuffled = (week: number) => {
    const rand = rng(`${SEED}:tydzien:${week}`);
    const list = [...MODES];
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  };
  const week = Math.floor((day - FIRST_DAY) / 7);
  const list = shuffled(week);
  // Ostatni motyw poprzedniego tygodnia nie może otwierać następnego.
  let previous: Mode | null = null;
  for (let w = 0; w <= week; w++) {
    const now = w === week ? list : shuffled(w);
    if (now[0] === previous) [now[0], now[1]] = [now[1], now[0]];
    previous = now[6];
  }
  return list[(day - FIRST_DAY) % 7];
}

function make(day: number): DailyLevel & { rate: number } {
  const mode = modeOn(day);
  const { sizes, margin, target } = RECIPES[mode];
  const rand = rng(`${SEED}:${day}`);
  const size = sizes[Math.floor(rand() * sizes.length)];
  const spec: LevelSpec = { order: day, difficulty: 'expert', seed: SEED, hidden: 'none', ...size };
  const limitOf = (par: number) => par + Math.max(3, Math.ceil(par * margin));
  const pool: { level: LevelDef; rate: number }[] = [];
  for (let tries = 0; pool.length < 60 && tries < 900; tries++) {
    const setup = compose(spec, rand);
    const quick = setup && solve(setup.vials, setup.capacity, 60, setup);
    if (!setup || !quick) continue;
    const level = { ...setup, id: '', order: day, difficulty: 'expert' as const, par: quick.moves.length };
    pool.push({ level, rate: winRate(level, rand, 100, limitOf(level.par)) });
  }
  const far = (rate: number) => Math.abs(Math.log((rate + 0.004) / (target + 0.004)));
  pool.sort((a, b) => far(a.rate) - far(b.rate));
  let best: (DailyLevel & { rate: number }) | null = null;
  for (const { level } of pool.slice(0, 10)) {
    const { id, order: _, difficulty: __, ...layout } = finalizeLevel(spec, level);
    const min = mode === 'exact' ? shortest(layout.vials, layout.capacity, 400_000) : null;
    if (mode === 'exact' && min === null) continue;
    const par = min ?? layout.par;
    const rate = winRate({ ...level, ...layout, par }, rand, 1000, limitOf(par));
    if (best && far(rate) >= far(best.rate)) continue;
    best = { day, mode, ...layout, id: id.replace(/^l/, 'd'), par, limit: mode === 'exact' ? par : limitOf(par), rate };
  }
  if (!best) throw new Error(`Dzień ${day} (${mode}): brak układu`);
  return best;
}

const [shard, shards] = process.argv.slice(2).map(Number);
if (shards) {
  const out = [];
  for (let day = FIRST_DAY + shard; day <= LAST_DAY; day += shards) out.push(make(day));
  process.stdout.write(JSON.stringify(out));
} else if (existsSync('levels/daily.json') && !process.argv.includes('--force')) {
  console.error('Wyzwania już istnieją. Zmiana dni, w które ktoś już grał, zepsuje ranking. Na pewno: npm run daily:build -- --force');
  process.exit(1);
} else {
  const n = Math.max(1, availableParallelism() - 2);
  const parts = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<(DailyLevel & { rate: number })[]>((resolve, reject) =>
    execFile(process.execPath, ['--import', 'tsx', fileURLToPath(import.meta.url), String(i), String(n)], { maxBuffer: 1 << 26 },
      (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout)))))));
  const all = parts.flat().sort((a, b) => a.day - b.day);
  writeFileSync('levels/daily.json', `[\n${all.map(({ rate: _, ...l }) => JSON.stringify(l)).join(',\n')}\n]\n`);
  for (const mode of MODES) {
    const rates = all.filter((l) => l.mode === mode);
    const sorted = rates.map((l) => l.rate * 100).sort((a, b) => a - b);
    const mid = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    console.log(mode.padEnd(7), 'dni', rates.length, 'wygrane bez planu % mediana', mid(sorted).toFixed(1), 'zakres', sorted[0].toFixed(1), sorted[sorted.length - 1].toFixed(1),
      '| ruchy mediana', mid(rates.map((l) => l.par)), 'max', Math.max(...rates.map((l) => l.par)));
  }
}
