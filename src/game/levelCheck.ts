import type { Layout, LevelDef } from './types';

const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];

function isLayout(l: Layout | undefined, ids: Set<string>): boolean {
  if (typeof l !== 'object' || l === null) return false;
  if (typeof l.id !== 'string' || !/^[a-z0-9-]{1,24}$/.test(l.id) || ids.has(l.id)) return false;
  ids.add(l.id);
  if (!Number.isInteger(l.capacity) || l.capacity < 2 || l.capacity > 12) return false;
  if (!Number.isInteger(l.par) || l.par < 1) return false;
  if (!Array.isArray(l.vials) || l.vials.length < 2 || l.vials.length > 18) return false;
  if (!l.vials.every((v) => typeof v === 'string' && v.length <= l.capacity && /^[A-L]*$/.test(v))) return false;
  if (l.hidden && !(Array.isArray(l.hidden) && l.hidden.every((h, j) => typeof h === 'string' && h.length === l.vials[j]?.length)))
    return false;
  for (const letters of [l.labels, l.locks])
    if (letters && !(Array.isArray(letters) && letters.length === l.vials.length && letters.every((c) => /^[A-L]?$/.test(c)))) return false;
  if (l.labels?.some((c, j) => c && l.vials[j])) return false;
  const counts = new Map<string, number>();
  for (const c of l.vials.join('')) counts.set(c, (counts.get(c) ?? 0) + 1);
  return [...counts.values()].every((n) => n === l.capacity);
}

/** Sprawdza pobraną listę poziomów, zanim zastąpi ona wbudowaną. */
export function isLevelList(data: unknown): data is LevelDef[] {
  if (!Array.isArray(data) || !data.length) return false;
  const ids = new Set<string>();
  return data.every((l: LevelDef, i) =>
    isLayout(l, ids) && l.order === i + 1 && DIFFICULTIES.includes(l.difficulty)
    && (l.finale === undefined || (Number.isInteger(l.finale) && l.finale >= 1))
    && (l.easier === undefined || isLayout(l.easier, ids)) && (l.harder === undefined || isLayout(l.harder, ids)));
}
