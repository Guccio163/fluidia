import bundled from '../../levels/levels.json';
import type { LevelDef } from '../game/types';

/** Poziomy wbudowane w aplikację. Baza danych będzie je później uzupełniać. */
export const levels = bundled as LevelDef[];
export const levelByOrder = (order: number) => levels.find((l) => l.order === order);
