/**
 * Tworzy poziomy według krzywej trudności i zapisuje levels/levels.json.
 * Z opcją --from 50 zostawia wcześniejsze poziomy bez zmian.
 */
import { availableParallelism } from 'node:os';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LEVEL_COUNT, specsFor } from '../src/game/curve';
import { generateTracks } from '../src/game/generator';
import type { LevelDef } from '../src/game/types';
import { readLevels, writeLevels } from './levelFile';

const self = fileURLToPath(import.meta.url);
const [shard, shards, first] = process.argv.slice(2).map(Number);
const fromFlag = process.argv.indexOf('--from');
const from = fromFlag < 0 ? 1 : Number(process.argv[fromFlag + 1]);

if (shards) {
  const out: LevelDef[] = [];
  for (let order = first + shard; order <= LEVEL_COUNT; order += shards) out.push(generateTracks(specsFor(order), 180));
  process.stdout.write(JSON.stringify(out));
} else if (existsSync('levels/levels.json') && !process.argv.includes('--force')) {
  console.error('To zastąpi wszystkie poziomy, także dodane ręcznie. Jeśli na pewno chcesz: npm run levels:build -- --force');
  process.exit(1);
} else {
  // Zostawiamy dwa rdzenie wolne, żeby komputer dało się normalnie używać.
  const n = Math.max(1, availableParallelism() - 2);
  const parts = await Promise.all(
    Array.from({ length: n }, (_, i) =>
      new Promise<LevelDef[]>((resolve, reject) =>
        execFile(process.execPath, ['--import', 'tsx', self, String(i), String(n), String(from)], { maxBuffer: 1 << 26 },
          (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout)))),
      ),
    ),
  );
  const kept = from > 1 ? readLevels().slice(0, from - 1) : [];
  if (!Number.isInteger(from) || kept.length !== from - 1) throw new Error('--from: podaj numer najwyżej o 1 większy od liczby poziomów');
  const levels = [...kept, ...parts.flat()].sort((a, b) => a.order - b.order);
  writeLevels(levels);
}
