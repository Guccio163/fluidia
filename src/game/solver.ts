/**
 * Solver działa na napisach (kolory od dna do góry) i zna też ukryte warstwy.
 * Szuka wiązką stanów, a dolne ograniczenie to liczba nadmiarowych bloków koloru:
 * jeden ruch może połączyć najwyżej jedną parę bloków.
 */
export interface Solution {
  moves: [from: number, to: number][];
  /** true, gdy długość równa się dolnemu ograniczeniu, czyli krócej się nie da. */
  optimal: boolean;
}

/** Zasady dodatkowe: litery etykiet i kłódek dla kolejnych fiolek, '' = zwykła fiolka. */
export interface Rules {
  labels?: string[];
  locks?: string[];
}

function isShut(vials: string[], index: number, capacity: number, rules: Rules): boolean {
  const key = rules.locks?.[index];
  return !!key && !vials.includes(key.repeat(capacity));
}

function runs(v: string): number {
  let n = v ? 1 : 0;
  for (let i = 1; i < v.length; i++) if (v[i] !== v[i - 1]) n++;
  return n;
}

function topCount(v: string): number {
  let n = 1;
  while (n < v.length && v[v.length - 1 - n] === v[v.length - 1]) n++;
  return n;
}

const uniform = (v: string) => v.length > 0 && topCount(v) === v.length;

export function pourText(vials: string[], from: number, to: number, capacity: number, rules: Rules = {}): string[] | null {
  const a = vials[from];
  const b = vials[to];
  if (from === to || !a || b.length >= capacity) return null;
  if (b && a[a.length - 1] !== b[b.length - 1]) return null;
  if (a.length === capacity && uniform(a)) return null;
  const label = rules.labels?.[to];
  if (label && label !== a[a.length - 1]) return null;
  if (isShut(vials, from, capacity, rules) || isShut(vials, to, capacity, rules)) return null;
  const n = Math.min(topCount(a), capacity - b.length);
  const out = vials.slice();
  out[from] = a.slice(0, -n);
  out[to] = b + a.slice(-n);
  return out;
}

export function usefulMoves(vials: string[], capacity: number, rules: Rules = {}): [number, number][] {
  const out: [number, number][] = [];
  const shut = vials.map((_, i) => isShut(vials, i, capacity, rules));
  const label = (i: number) => rules.labels?.[i] || '';
  // Zwykłe puste fiolki są zamienne, więc wystarczy pierwsza.
  const firstEmpty = vials.findIndex((v, i) => !v && !shut[i] && !label(i));
  for (let i = 0; i < vials.length; i++) {
    const a = vials[i];
    if (!a || shut[i] || (a.length === capacity && uniform(a))) continue;
    for (let j = 0; j < vials.length; j++) {
      const b = vials[j];
      if (i === j || shut[j] || b.length >= capacity) continue;
      const top = a[a.length - 1];
      if (label(j) && label(j) !== top) continue;
      if (b) {
        if (top === b[b.length - 1]) out.push([i, j]);
      } else if (label(j) ? !(uniform(a) && label(i)) : j === firstEmpty && !uniform(a)) out.push([i, j]);
    }
  }
  return out;
}

export function lowerBound(vials: string[]): number {
  const colors = new Set(vials.join(''));
  return vials.reduce((s, v) => s + runs(v), 0) - colors.size;
}

export const solved = (vials: string[], capacity: number) =>
  vials.every((v) => !v || (v.length === capacity && uniform(v)));

interface Node {
  vials: string[];
  parent: Node | null;
  move: [number, number] | null;
  score: number;
}

/** Im niżej, tym lepiej: mało bloków, dużo pustych fiolek i jednolitych podstaw. */
function evaluate(vials: string[]): number {
  let s = 0;
  for (const v of vials) {
    s += runs(v) * 4;
    if (!v) s -= 3;
    else if (uniform(v)) s -= 1;
  }
  return s;
}

export function solve(start: string[], capacity: number, beam = 400, rules: Rules = {}): Solution | null {
  const bound = lowerBound(start);
  let layer: Node[] = [{ vials: start, parent: null, move: null, score: 0 }];
  // Kolejność zwykłych fiolek nie ma znaczenia, ale etykieta i kłódka wyróżniają swoją.
  const marks = start.map((_, i) => `/${rules.labels?.[i] ?? ''}/${rules.locks?.[i] ?? ''}`);
  const keyOf = (vials: string[]) => vials.map((v, i) => v + marks[i]).sort().join('|');
  const seen = new Set<string>([keyOf(start)]);
  const maxDepth = start.join('').length * 2;
  for (let depth = 0; depth <= maxDepth && layer.length; depth++) {
    const done = layer.find((n) => solved(n.vials, capacity));
    if (done) {
      const moves: [number, number][] = [];
      for (let n: Node | null = done; n?.move; n = n.parent) moves.push(n.move);
      return { moves: moves.reverse(), optimal: moves.length === bound };
    }
    const next: Node[] = [];
    for (const node of layer) {
      for (const move of usefulMoves(node.vials, capacity, rules)) {
        const vials = pourText(node.vials, move[0], move[1], capacity, rules)!;
        const key = keyOf(vials);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ vials, parent: node, move, score: evaluate(vials) + 3 * (rules.locks?.filter((_, i) => isShut(vials, i, capacity, rules)).length ?? 0) });
      }
    }
    next.sort((a, b) => a.score - b.score);
    layer = next.slice(0, beam);
  }
  return null;
}

/**
 * Najmniejsza możliwa liczba ruchów albo null, gdy szukanie przekroczy podany rozmiar.
 * Przegląda stany od najkrótszych (A*), więc pierwsze rozwiązanie jest na pewno najkrótsze.
 */
export function shortest(start: string[], capacity: number, maxStates: number): number | null {
  const keyOf = (vials: string[]) => vials.slice().sort().join('|');
  const best = new Map<string, number>([[keyOf(start), 0]]);
  // Kubełki według szacowanej długości całego rozwiązania; w kubełku najpierw stany najbliżej końca.
  const buckets: { vials: string[]; moves: number }[][] = [];
  const push = (vials: string[], moves: number) => (buckets[moves + lowerBound(vials)] ??= []).push({ vials, moves });
  push(start, 0);
  for (let total = 0; total < buckets.length; total++) {
    const bucket = buckets[total];
    while (bucket?.length) {
      const { vials, moves } = bucket.pop()!;
      if (best.get(keyOf(vials))! < moves) continue;
      if (solved(vials, capacity)) return moves;
      for (const [from, to] of usefulMoves(vials, capacity)) {
        const next = pourText(vials, from, to, capacity)!;
        const key = keyOf(next);
        if ((best.get(key) ?? Infinity) <= moves + 1) continue;
        best.set(key, moves + 1);
        if (best.size > maxStates) return null;
        push(next, moves + 1);
      }
    }
  }
  return null;
}
