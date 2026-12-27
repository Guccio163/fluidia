import type { Layout, LevelDef, Track } from './types';

/** Co wiemy o graczu, żeby dobrać mu układ. Zostaje tylko na urządzeniu. */
export interface Skill {
  /** Układ, który dostanie na następnym poziomie. */
  track: Track;
  /** Ile poziomów z rzędu wygrał za pierwszym razem i z zapasem ruchów. */
  clean: number;
  /** Ile prób z rzędu przegrał. */
  fails: number;
  /** Rozpoczęty poziom. Jego układ nie zmienia się po wyjściu z gry. */
  current: { order: number; track: Track } | null;
}

export const newSkill: Skill = { track: 0, clean: 0, fails: 0, current: null };

const CLEAN_WINS_UP = 3;
const FAILS_DOWN = 3;
const FAILS_EASIER_LAYOUT = 5;
/** Wygrana z zapasem: zużyta najwyżej połowa ruchów ponad najkrótsze rozwiązanie. */
const CLEAN_SHARE = 0.5;

const clamp = (n: number) => Math.max(-1, Math.min(1, n)) as Track;

export function layoutsOf(level: LevelDef): Layout[] {
  return [level, level.easier, level.harder].filter((l) => l !== undefined);
}

export function withLayout(level: LevelDef, track: Track): LevelDef {
  const { easier, harder, ...normal } = level;
  const layout = track < 0 ? easier : track > 0 ? harder : undefined;
  // Zakryte warstwy, etykiety i kłódki zwykłego układu nie mogą zostać przy innym.
  return layout ? { ...normal, hidden: undefined, labels: undefined, locks: undefined, ...layout } : normal;
}

export const trackFor = (skill: Skill, order: number): Track =>
  skill.current?.order === order ? skill.current.track : skill.track;

export function startLevel(skill: Skill, order: number): Skill {
  return skill.current?.order === order ? skill : { ...skill, current: { order, track: skill.track } };
}

export function afterFail(skill: Skill, order: number): Skill {
  const { current } = startLevel(skill, order);
  const fails = skill.fails + 1;
  return {
    track: fails % FAILS_DOWN === 0 ? clamp(skill.track - 1) : skill.track,
    clean: 0,
    fails,
    current: fails >= FAILS_EASIER_LAYOUT ? { order, track: -1 } : current,
  };
}

export function afterWin(skill: Skill, moves: number, par: number, limit: number): Skill {
  const isClean = skill.fails === 0 && moves <= par + (limit - par) * CLEAN_SHARE;
  const clean = isClean ? skill.clean + 1 : 0;
  const up = clean >= CLEAN_WINS_UP;
  return { track: up ? clamp(skill.track + 1) : skill.track, clean: up ? 0 : clean, fails: 0, current: null };
}
