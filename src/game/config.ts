import type { Difficulty, LevelDef } from './types';

/** Wszystkie limity w jednym miejscu, żeby później łatwo podpiąć pod nie np. reklamy. */
export const EXTRA_VIALS_PER_LEVEL = 1;

export function undoLimit(capacity: number): number {
  if (capacity >= 8) return 10;
  if (capacity >= 6) return 8;
  return 5;
}

/** O ile więcej ruchów niż solver może zrobić gracz, żeby zaliczyć poziom. Im trudniej, tym mniejszy zapas. */
const MARGIN: Record<Difficulty, number> = { easy: 0.6, medium: 0.45, hard: 0.35, expert: 0.3 };
/** Zakrytych warstw nie da się przewidzieć, więc dają dodatkowy zapas. */
const HIDDEN_MARGIN = 0.2;
const MIN_EXTRA_MOVES = 3;

/** Najwięcej ruchów, w których trzeba ukończyć poziom. */
export function moveLimit(level: Pick<LevelDef, 'par' | 'difficulty' | 'hidden'>): number {
  const margin = MARGIN[level.difficulty] + (level.hidden?.some((h) => h.includes('1')) ? HIDDEN_MARGIN : 0);
  return level.par + Math.max(MIN_EXTRA_MOVES, Math.ceil(level.par * margin - 1e-9));
}
