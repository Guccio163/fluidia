/** Tworzy komplet poziomów według krzywej trudności i zapisuje levels/levels.json. */
import { availableParallelism } from 'node:os';
import { existsSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LEVEL_COUNT, specsFor } from '../src/game/curve';
import { generateTracks } from '../src/game/generator';
import type { LevelDef } from '../src/game/types';
import { writeLevels } from './levelFile';

const self = fileURLToPath(import.meta.url);
const [shard, shards] = process.argv.slice(2).map(Number);

if (shards) {
  const out: LevelDef[] = [];
  for (let order = shard + 1; order <= LEVEL_COUNT; order += shards) out.push(generateTracks(specsFor(order), 180));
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
        execFile(process.execPath, ['--import', 'tsx', self, String(i), String(n)], { maxBuffer: 1 << 26 },
          (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout)))),
      ),
    ),
  );
  const levels = parts.flat().sort((a, b) => a.order - b.order);
  writeLevels(levels);
}
