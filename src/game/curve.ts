import type { HiddenMode, LevelSpec } from './generator';
import type { Difficulty } from './types';

export const LEVEL_COUNT = 150;

const RHYTHM: Difficulty[] = [
  'easy', 'medium', 'medium', 'easy', 'hard',
  'easy', 'medium', 'medium', 'easy', 'expert',
];

interface Band {
  until: number;
  /** Zakres kolorów rośnie liniowo w obrębie pasma. */
  normal: [number, number];
  hard: { capacity: number; colors: [number, number] };
  expert: { capacity: number; colors: [number, number] };
}

const BANDS: Band[] = [
  { until: 10, normal: [2, 3], hard: { capacity: 4, colors: [4, 4] }, expert: { capacity: 4, colors: [4, 4] } },
  { until: 30, normal: [4, 5], hard: { capacity: 6, colors: [4, 4] }, expert: { capacity: 6, colors: [5, 5] } },
  { until: 60, normal: [5, 7], hard: { capacity: 6, colors: [5, 6] }, expert: { capacity: 8, colors: [5, 5] } },
  { until: 100, normal: [7, 9], hard: { capacity: 6, colors: [6, 7] }, expert: { capacity: 8, colors: [6, 6] } },
  { until: 150, normal: [9, 12], hard: { capacity: 8, colors: [7, 8] }, expert: { capacity: 10, colors: [7, 8] } },
];

const lerp = ([a, b]: [number, number], t: number) => Math.round(a + (b - a) * t);

export function difficultyAt(order: number): Difficulty {
  return RHYTHM[(order - 1) % 10];
}

function hiddenAt(order: number): HiddenMode {
  if (order < 30) return 'none';
  const pos = ((order - 1) % 10) + 1;
  if (pos === 3 || pos === 8) return 'all';
  if (pos === 5 && order > 60) return 'half';
  if (pos === 10 && order >= 60) return 'half';
  return 'none';
}

export function specFor(order: number, seed = 'fluidia-1'): LevelSpec {
  const index = BANDS.findIndex((b) => order <= b.until);
  const band = BANDS[index];
  const start = index ? BANDS[index - 1].until + 1 : 1;
  const t = (order - start) / (band.until - start);
  const difficulty = difficultyAt(order);
  let colors: number;
  let capacity = 4;
  if (difficulty === 'hard' || difficulty === 'expert') {
    capacity = band[difficulty].capacity;
    colors = lerp(band[difficulty].colors, t);
  } else {
    colors = lerp(band.normal, t);
    // Łatwy poziom daje oddech: ma mniej kolorów niż sąsiednie.
    if (difficulty === 'easy' && order > 10) colors -= order > 100 ? 3 : 1;
  }
  return { order, difficulty, colors, capacity, empty: 2, hidden: hiddenAt(order), seed };
}
