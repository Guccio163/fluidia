/** Tworzy komplet poziomów według krzywej trudności i zapisuje levels/levels.json. */
import { availableParallelism } from 'node:os';
import { writeFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { LEVEL_COUNT, specFor } from '../src/game/curve';
import { generateLevel } from '../src/game/generator';
import type { LevelDef } from '../src/game/types';

const self = fileURLToPath(import.meta.url);
const [shard, shards] = process.argv.slice(2).map(Number);

if (shards) {
  const out: LevelDef[] = [];
  for (let order = shard + 1; order <= LEVEL_COUNT; order += shards) out.push(generateLevel(specFor(order)));
  process.stdout.write(JSON.stringify(out));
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
  writeFileSync('levels/levels.json', `[\n${levels.map((l) => JSON.stringify(l)).join(',\n')}\n]\n`);
  console.log(`Zapisano ${levels.length} poziomów`);
}
