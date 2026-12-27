export interface Result {
  stars: 1 | 2 | 3;
  moves: number;
}

export interface Progress {
  /** Numer najdalszego odblokowanego poziomu. */
  unlocked: number;
  /** Najlepsze wyniki według identyfikatora poziomu. */
  results: Record<string, Result>;
}

export const emptyProgress: Progress = { unlocked: 1, results: {} };

/** Zostaje zawsze lepszy wynik. */
export function mergeResult(a: Result | undefined, b: Result): Result {
  if (!a) return b;
  return { stars: Math.max(a.stars, b.stars) as Result['stars'], moves: Math.min(a.moves, b.moves) };
}

/** Łączy postęp z dwóch urządzeń. Nic się nigdy nie cofa. */
export function mergeProgress(a: Progress, b: Progress): Progress {
  const results = { ...a.results };
  for (const [id, r] of Object.entries(b.results)) results[id] = mergeResult(results[id], r);
  return { unlocked: Math.max(a.unlocked, b.unlocked), results };
}

/**
 * Wyniki trzymamy w bazie jako jeden napis "id:gwiazdki:ruchy;".
 * Dzięki temu reguły bazy mogą sprawdzić cały format i ograniczyć rozmiar.
 */
export function encodeResults(results: Progress['results']): string {
  return Object.keys(results)
    .sort()
    .map((id) => `${id}:${results[id].stars}:${results[id].moves};`)
    .join('');
}

export function decodeResults(text: string): Progress['results'] {
  const out: Progress['results'] = {};
  for (const [, id, stars, moves] of text.matchAll(/([a-z0-9-]+):([1-3]):(\d+);/g))
    out[id] = { stars: Number(stars) as Result['stars'], moves: Number(moves) };
  return out;
}

export const sameProgress = (a: Progress, b: Progress) =>
  a.unlocked === b.unlocked && encodeResults(a.results) === encodeResults(b.results);
