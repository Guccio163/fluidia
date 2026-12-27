/** Wszystkie limity w jednym miejscu, żeby później łatwo podpiąć pod nie np. reklamy. */
export const EXTRA_VIALS_PER_LEVEL = 1;

export function undoLimit(capacity: number): number {
  if (capacity >= 8) return 10;
  if (capacity >= 6) return 8;
  return 5;
}

/** Ile ruchów ponad rozwiązanie solvera wolno zrobić na 3 i 2 gwiazdki. */
export const THREE_STARS_RATIO = 1.15;
export const TWO_STARS_RATIO = 1.5;
