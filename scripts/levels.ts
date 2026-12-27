/**
 * Dodawanie, zamiana i usuwanie pojedynczych poziomów.
 *
 *   npm run levels -- add --colors 8 --capacity 6 --difficulty hard --hidden half
 *   npm run levels -- add --vials "ABAB,BABA,," --capacity 4 --difficulty easy
 *   npm run levels -- replace --order 37 --colors 6 --difficulty medium
 *   npm run levels -- remove --order 37
 *   npm run levels -- check
 */
import { parseArgs } from 'node:util';
import { finalizeLevel, generateLevel, hiddenMask, type HiddenMode } from '../src/game/generator';
import { solve } from '../src/game/solver';
import { layoutsOf } from '../src/game/adapt';
import type { Difficulty, LevelDef } from '../src/game/types';
import { readLevels, writeLevels } from './levelFile';

const { positionals: [command], values: o } = parseArgs({
  allowPositionals: true,
  options: {
    order: { type: 'string' }, colors: { type: 'string' }, capacity: { type: 'string', default: '4' },
    empty: { type: 'string', default: '2' }, difficulty: { type: 'string', default: 'medium' },
    hidden: { type: 'string', default: 'none' }, vials: { type: 'string' },
  },
});

function number(name: string, text: string | undefined, min: number, max: number) {
  const n = Number(text);
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`--${name}: podaj liczbę od ${min} do ${max}`);
  return n;
}
function oneOf<T extends string>(name: string, text: string, allowed: T[]): T {
  if (!allowed.includes(text as T)) throw new Error(`--${name}: dozwolone ${allowed.join(', ')}`);
  return text as T;
}

function make(order: number): LevelDef {
  const difficulty = oneOf<Difficulty>('difficulty', o.difficulty!, ['easy', 'medium', 'hard', 'expert']);
  const hidden = oneOf<HiddenMode>('hidden', o.hidden!, ['none', 'half', 'all']);
  const capacity = number('capacity', o.capacity, 2, 12);
  const fromVials = (vials: string[]) => finalizeLevel({ order, difficulty }, { capacity, vials, hidden: hiddenMask(vials, hidden) });
  const level = o.vials !== undefined
    ? fromVials(o.vials.split(',').map((v) => v.trim().toUpperCase()))
    : generateLevel({
        order, difficulty, capacity, hidden, seed: String(Date.now()),
        colors: number('colors', o.colors, 2, 12), empty: number('empty', o.empty, 1, 4),
      });
  console.log(`Poziom ${order} da się przejść w ${level.par} ruchach`);
  return level;
}

try {
  const levels = readLevels();
  if (command === 'add') writeLevels([...levels, make(levels.length + 1)]);
  else if (command === 'replace') {
    const order = number('order', o.order, 1, levels.length);
    const level = make(order);
    writeLevels(levels.map((l) => (l.order === order ? level : l)));
  } else if (command === 'remove') {
    const order = number('order', o.order, 1, levels.length);
    writeLevels(levels.filter((l) => l.order !== order));
  } else if (command === 'check') {
    const bad = levels.filter((l) => layoutsOf(l).some((v) => !solve(v.vials, v.capacity, 600, v)));
    if (bad.length) throw new Error(`Nierozwiązywalne poziomy: ${bad.map((l) => l.order).join(', ')}`);
    writeLevels(levels);
  } else throw new Error('Komendy: add, replace, remove, check');
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
