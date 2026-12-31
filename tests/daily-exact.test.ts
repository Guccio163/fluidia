import { expect, it } from 'vitest';
import list from '../levels/daily.json';
import type { DailyLevel } from '../src/game/daily';
import { shortest, solve } from '../src/game/solver';

it('limit "Co do ruchu" to dowiedzione minimum', () => {
  for (const l of (list as DailyLevel[]).filter((x) => x.mode === 'exact')) expect(shortest(l.vials, l.capacity, 400_000)).toBe(l.limit);
}, 60_000);
it('najkrótsze rozwiązanie nigdy nie jest dłuższe od znalezionego zwykłym solverem', () => {
  expect(shortest(['ABAB', 'BABA', '', ''], 4, 1e5)).toBeLessThanOrEqual(solve(['ABAB', 'BABA', '', ''], 4)!.moves.length);
});
