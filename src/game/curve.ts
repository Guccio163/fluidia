import type { HiddenMode, LevelSpec } from './generator';
import type { Difficulty } from './types';

export const LEVEL_COUNT = 300;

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
  { until: 100, normal: [7, 9], hard: { capacity: 6, colors: [6, 7] }, expert: { capacity: 8, colors: [6, 7] } },
  { until: 200, normal: [8, 11], hard: { capacity: 6, colors: [7, 8] }, expert: { capacity: 8, colors: [7, 8] } },
  { until: 300, normal: [10, 12], hard: { capacity: 8, colors: [7, 8] }, expert: { capacity: 10, colors: [7, 8] } },
];

const lerp = ([a, b]: [number, number], t: number) => Math.round(a + (b - a) * t);

export function difficultyAt(order: number): Difficulty {
  if (isFinale(order)) return 'expert';
  return order <= TUTORIAL_COLORS.length ? 'easy' : RHYTHM[(order - 1) % 10];
}

/** Od tego poziomu są finały, a zaraz po pierwszym wchodzą etykiety. Kłódki dochodzą po drugim finale. */
export const SPECIAL_FROM = 50;
const LOCKS_FROM = 76;
const FINALE_EVERY = 25;

export const isFinale = (order: number) => order >= SPECIAL_FROM && order % FINALE_EVERY === 0;

type Extra = Pick<LevelSpec, 'empty' | 'labels' | 'lock' | 'picture'> & { capacity?: number };
const PLAIN: Extra[] = [{ empty: 2 }];
const LABELS: Extra[] = [{ empty: 1, labels: 1 }, { empty: 1, labels: 2 }, { empty: 2, labels: 1 }];
const LOCKS: Extra[] = [{ empty: 1, lock: 'empty' }, { empty: 2, lock: 'full' }, { empty: 2, lock: 'empty' }];
const BOTH: Extra[] = [{ empty: 1, labels: 1, lock: 'empty' }, { empty: 1, labels: 2, lock: 'full' }, { empty: 2, labels: 1, lock: 'full' }];
const pictures = (picture: number): Extra[] => [4, 5, 6].flatMap((capacity) => [
  { capacity, empty: 2, picture }, { capacity, empty: 1, labels: 1, picture },
]);

/** Która mechanika trafia na dany poziom. Rytm powtarza się co 20 poziomów. */
function extrasAt(order: number): Extra[] {
  if (order <= SPECIAL_FROM) return PLAIN;
  if (order === SPECIAL_FROM + 1) return [{ empty: 2, labels: 1 }];
  if (order === LOCKS_FROM) return [{ empty: 2, lock: 'empty' }];
  const locks = order >= LOCKS_FROM;
  if (isFinale(order)) return locks ? BOTH : LABELS;
  const odd = Math.floor((order - 1) / 10) % 2 === 1;
  switch (order % 10) {
    case 2: return LABELS;
    case 4: return pictures(Math.floor(order / 10));
    case 5: return locks ? LOCKS : LABELS;
    case 6: return locks && odd ? LOCKS : LABELS;
    case 7: return locks ? (odd ? BOTH : LOCKS) : PLAIN;
    case 8:
    case 9: return odd ? LABELS : PLAIN;
    case 0: return locks ? BOTH : LABELS;
    default: return PLAIN;
  }
}

function hiddenAt(order: number): HiddenMode {
  if (order < 12 || order === LOCKS_FROM) return 'none';
  if (isFinale(order)) return 'half';
  const pos = ((order - 1) % 10) + 1;
  if (pos === 3 || pos === 8) return 'all';
  if (pos === 5 && order > 40) return 'half';
  if (pos === 10 && order >= 40) return 'half';
  return 'none';
}

/** Opisy, spośród których generator wybiera układy poziomu: o podobnej, ale nie tej samej wielkości. */
export function specsFor(order: number, seed = 'fluidia-2'): LevelSpec[] {
  const difficulty = difficultyAt(order);
  const base = { order, difficulty, capacity: 4, empty: 2, hidden: hiddenAt(order), seed,
    ...(isFinale(order) ? { finale: order / FINALE_EVERY - 1 } : {}) };
  const withExtras = (specs: LevelSpec[]) => specs.flatMap((s) => extrasAt(order).map((extra) => ({ ...s, ...extra })));
  if (order <= TUTORIAL_COLORS.length) return [{ ...base, colors: TUTORIAL_COLORS[order - 1] }];
  const index = BANDS.findIndex((b) => order <= b.until);
  const band = BANDS[index];
  const start = index ? BANDS[index - 1].until + 1 : 1;
  const t = (order - start) / (band.until - start);
  if (difficulty === 'hard' || difficulty === 'expert') {
    const { capacity, colors } = band[difficulty];
    const c = lerp(colors, t);
    return withExtras([c - 1, c, c + 1].map((n) => ({ ...base, capacity, colors: n })));
  }
  // Łatwy poziom daje oddech: ma mniej kolorów niż sąsiednie.
  const c = lerp(band.normal, t) - (difficulty === 'easy' ? (order > 100 ? 3 : 1) : 0);
  // Im więcej kolorów, tym szerzej trzeba szukać lżejszego układu.
  const [from, to] = order <= 10 ? [-1, 1] : order <= 60 ? [-2, 2] : order <= 100 ? [-3, 1] : [-4, 0];
  return withExtras(Array.from({ length: to - from + 1 }, (_, i) => ({ ...base, colors: Math.min(12, Math.max(3, c + from + i)) })));
}
