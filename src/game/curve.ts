import type { HiddenMode, LevelSpec } from './generator';
import type { Difficulty } from './types';

export const LEVEL_COUNT = 150;

const RHYTHM: Difficulty[] = [
  'easy', 'medium', 'medium', 'easy', 'hard',
  'easy', 'medium', 'medium', 'easy', 'expert',
];

/** Pierwsze poziomy uczą zasad i mają po jednym, bardzo prostym układzie. */
const TUTORIAL_COLORS = [2, 3, 3];

interface Band {
  until: number;
  /** Zakres kolorów rośnie liniowo w obrębie pasma. */
  normal: [number, number];
  hard: { capacity: number; colors: [number, number] };
  expert: { capacity: number; colors: [number, number] };
}

const BANDS: Band[] = [
  { until: 10, normal: [4, 4], hard: { capacity: 4, colors: [5, 5] }, expert: { capacity: 6, colors: [5, 5] } },
  { until: 30, normal: [5, 6], hard: { capacity: 6, colors: [5, 6] }, expert: { capacity: 6, colors: [6, 6] } },
  { until: 60, normal: [6, 8], hard: { capacity: 6, colors: [6, 7] }, expert: { capacity: 8, colors: [6, 6] } },
  { until: 100, normal: [8, 10], hard: { capacity: 6, colors: [7, 8] }, expert: { capacity: 8, colors: [6, 7] } },
  { until: 150, normal: [10, 12], hard: { capacity: 8, colors: [7, 8] }, expert: { capacity: 10, colors: [7, 8] } },
];

const lerp = ([a, b]: [number, number], t: number) => Math.round(a + (b - a) * t);

export function difficultyAt(order: number): Difficulty {
  return order <= TUTORIAL_COLORS.length ? 'easy' : RHYTHM[(order - 1) % 10];
}

function hiddenAt(order: number): HiddenMode {
  if (order < 12) return 'none';
  const pos = ((order - 1) % 10) + 1;
  if (pos === 3 || pos === 8) return 'all';
  if (pos === 5 && order > 40) return 'half';
  if (pos === 10 && order >= 40) return 'half';
  return 'none';
}

/** Opisy, spośród których generator wybiera układy poziomu: o podobnej, ale nie tej samej wielkości. */
export function specsFor(order: number, seed = 'fluidia-2'): LevelSpec[] {
  const difficulty = difficultyAt(order);
  const base = { order, difficulty, capacity: 4, empty: 2, hidden: hiddenAt(order), seed };
  if (order <= TUTORIAL_COLORS.length) return [{ ...base, colors: TUTORIAL_COLORS[order - 1] }];
  const index = BANDS.findIndex((b) => order <= b.until);
  const band = BANDS[index];
  const start = index ? BANDS[index - 1].until + 1 : 1;
  const t = (order - start) / (band.until - start);
  if (difficulty === 'hard' || difficulty === 'expert') {
    const { capacity, colors } = band[difficulty];
    const c = lerp(colors, t);
    return [c - 1, c, c + 1].map((n) => ({ ...base, capacity, colors: n }));
  }
  // Łatwy poziom daje oddech: ma mniej kolorów niż sąsiednie.
  const c = lerp(band.normal, t) - (difficulty === 'easy' ? (order > 100 ? 3 : 1) : 0);
  // Im więcej kolorów, tym szerzej trzeba szukać lżejszego układu.
  const [from, to] = order <= 10 ? [-1, 1] : order <= 60 ? [-2, 2] : order <= 100 ? [-3, 1] : [-4, 0];
  return Array.from({ length: to - from + 1 }, (_, i) => ({ ...base, colors: Math.min(12, Math.max(3, c + from + i)) }));
}
