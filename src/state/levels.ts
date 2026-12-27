import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';
import bundled from '../../levels/levels.json';
import { SITE_URL } from '../config';
import { isLevelList } from '../game/levelCheck';
import type { LevelDef } from '../game/types';

const KEY = 'fluidia/levels';
const DAY_MS = 24 * 60 * 60_000;

interface Cache {
  version: string;
  checkedAt: number;
  /** Poziomy, które były wbudowane przy pobraniu. Po aktualizacji gry pobieramy od nowa. */
  builtIn: string;
  levels: LevelDef[] | null;
}

let levels = bundled as LevelDef[];
const builtIn = `${levels.length}:${levels[levels.length - 1].id}`;
const listeners = new Set<() => void>();

const show = (next: LevelDef[]) => {
  levels = next;
  listeners.forEach((l) => l());
};

export const getLevels = () => levels;
export const useLevels = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    getLevels,
    getLevels,
  );

async function fetchJson(path: string): Promise<unknown> {
  const response = await fetch(`${SITE_URL}/levels/${path}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

/**
 * Najwyżej raz dziennie sprawdza na GitHub Pages, czy są nowe poziomy.
 * Strona web zawsze ma aktualne poziomy, bo publikujemy je razem z nią.
 */
export async function refreshLevels() {
  if (Platform.OS === 'web') return;
  try {
    const raw = await AsyncStorage.getItem(KEY);
    let cache = raw ? (JSON.parse(raw) as Cache) : null;
    if (cache?.builtIn !== builtIn) cache = null;
    if (cache?.levels && isLevelList(cache.levels)) show(cache.levels);
    if (cache && Date.now() - cache.checkedAt < DAY_MS && Date.now() >= cache.checkedAt) return;

    const { version } = (await fetchJson('version.json')) as { version: string };
    if (!/^[a-z0-9]{1,16}$/.test(version)) throw new Error('Zły numer wersji poziomów');
    let list = cache?.levels ?? null;
    if (version !== cache?.version) {
      const data = await fetchJson(`levels-${version}.json`);
      if (!isLevelList(data)) throw new Error('Pobrane poziomy mają zły format');
      list = data;
      show(data);
    }
    const next: Cache = { version, checkedAt: Date.now(), builtIn, levels: list };
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
  } catch (e) {
    // Bez internetu gramy na poziomach, które już są na urządzeniu.
    console.warn('Nie udało się sprawdzić nowych poziomów', e);
  }
}
