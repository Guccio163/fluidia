import type { Setup } from './types';

/** Zasady wykraczające poza zwykłe przelewanie. Nowa pozycja wymaga przykładu poniżej i tekstów w i18n. */
export type Mechanic = 'hidden' | 'label' | 'lock';

export function mechanicsOf(level: Setup): Mechanic[] {
  const out: Mechanic[] = [];
  if (level.hidden?.some((mask) => mask.includes('1'))) out.push('hidden');
  if (level.labels?.some(Boolean)) out.push('label');
  if (level.locks?.some(Boolean)) out.push('lock');
  return out;
}

export interface Demo {
  setup: Setup;
  /** Kolejne ruchy [z, do]. Niedozwolony ruch pokazuje, że fiolka odmawia. */
  moves: [number, number][];
}

/** Miniaturowe plansze, które same grają w oknie z objaśnieniem. */
export const DEMOS: Record<Mechanic, Demo> = {
  hidden: {
    setup: { capacity: 3, vials: ['BAC', 'CC', ''], hidden: ['110', '00', ''] },
    moves: [[0, 1], [0, 2]],
  },
  label: {
    setup: { capacity: 3, vials: ['BA', 'AB', ''], labels: ['', '', 'A'] },
    moves: [[1, 2], [0, 2], [1, 0], [1, 2]],
  },
  lock: {
    setup: { capacity: 3, vials: ['AA', 'BBA', ''], locks: ['', '', 'A'] },
    moves: [[1, 2], [1, 0], [1, 2]],
  },
};
