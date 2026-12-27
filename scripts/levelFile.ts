import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { hashId } from '../src/game/generator';
import { isLevelList } from '../src/game/levelCheck';
import type { LevelDef } from '../src/game/types';

const FILE = 'levels/levels.json';
const PUBLIC = 'public/levels';

export const readLevels = (): LevelDef[] => JSON.parse(readFileSync(FILE, 'utf8'));

/** Zapisuje poziomy w źródle i w plikach, które gra na telefonie pobiera ze strony. */
export function writeLevels(list: LevelDef[]) {
  const levels = list.map((l, i) => ({ ...l, order: i + 1 }));
  if (!isLevelList(levels)) throw new Error('Lista poziomów ma zły format, nic nie zapisano');
  writeFileSync(FILE, `[\n${levels.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
  const text = JSON.stringify(levels);
  const version = hashId(text);
  mkdirSync(PUBLIC, { recursive: true });
  for (const f of readdirSync(PUBLIC)) if (/^levels-.*\.json$/.test(f)) rmSync(`${PUBLIC}/${f}`);
  writeFileSync(`${PUBLIC}/levels-${version}.json`, text);
  writeFileSync(`${PUBLIC}/version.json`, JSON.stringify({ version }));
  console.log(`Zapisano ${levels.length} poziomów, wersja ${version}`);
}
