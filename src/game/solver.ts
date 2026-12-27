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

export function pourText(vials: string[], from: number, to: number, capacity: number): string[] | null {
  const a = vials[from];
  const b = vials[to];
  if (from === to || !a || b.length >= capacity) return null;
  if (b && a[a.length - 1] !== b[b.length - 1]) return null;
  if (a.length === capacity && uniform(a)) return null;
  const n = Math.min(topCount(a), capacity - b.length);
  const out = vials.slice();
  out[from] = a.slice(0, -n);
  out[to] = b + a.slice(-n);
  return out;
}

export function usefulMoves(vials: string[], capacity: number): [number, number][] {
  const out: [number, number][] = [];
  const firstEmpty = vials.indexOf('');
  for (let i = 0; i < vials.length; i++) {
    const a = vials[i];
    if (!a || (a.length === capacity && uniform(a))) continue;
    for (let j = 0; j < vials.length; j++) {
      const b = vials[j];
      if (i === j || b.length >= capacity) continue;
      if (b ? a[a.length - 1] === b[b.length - 1] : j === firstEmpty && !uniform(a)) out.push([i, j]);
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

export function solve(start: string[], capacity: number, beam = 400): Solution | null {
  const bound = lowerBound(start);
  let layer: Node[] = [{ vials: start, parent: null, move: null, score: 0 }];
  const seen = new Set<string>([start.slice().sort().join('|')]);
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
      for (const move of usefulMoves(node.vials, capacity)) {
        const vials = pourText(node.vials, move[0], move[1], capacity)!;
        const key = vials.slice().sort().join('|');
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ vials, parent: node, move, score: evaluate(vials) });
      }
    }
    next.sort((a, b) => a.score - b.score);
    layer = next.slice(0, beam);
  }
  return null;
}

/** Jak często ktoś, kto przelewa bez planu, utknie (0..1). Miara trudności. */
export function stuckRate(start: string[], capacity: number, rand: () => number, tries = 60): number {
  let stuck = 0;
  for (let t = 0; t < tries; t++) {
    let vials = start;
    let win = false;
    for (let step = 0; step < 400; step++) {
      if (solved(vials, capacity)) {
        win = true;
        break;
      }
      const moves = usefulMoves(vials, capacity);
      if (!moves.length) break;
      const [f, to] = moves[Math.floor(rand() * moves.length)];
      vials = pourText(vials, f, to, capacity)!;
    }
    if (!win) stuck++;
  }
  return stuck / tries;
}
