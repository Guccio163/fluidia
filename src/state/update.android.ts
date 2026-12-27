import AsyncStorage from '@react-native-async-storage/async-storage';
import { nativeBuildVersion } from 'expo-application';
import { File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';
import { AppState } from 'react-native';
import { useSyncExternalStore } from 'react';
import { apkUrl, SITE_URL } from '../config';
import { isNewer, isRelease, type Release } from '../game/release';
import type { UpdateState } from './update';

const KEY = 'fluidia/update';
/** Wracając do gry, nie pytamy o wersję częściej niż co kwadrans. */
const CHECK_GAP_MS = 15 * 60_000;
const FLAG_GRANT_READ_URI_PERMISSION = 1;

const installed = Number(nativeBuildVersion) || 0;
let state: UpdateState = { release: null, step: 'idle', progress: 0 };
let lastCheck = 0;
const listeners = new Set<() => void>();

function set(patch: Partial<UpdateState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export const useUpdate = () =>
  useSyncExternalStore((l) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  }, () => state);

const apkFile = (r: Release) => new File(Paths.cache, `fluidia-${r.versionCode}.apk`);
const isDownloaded = (r: Release) => {
  const file = apkFile(r);
  return file.exists && file.size === r.size;
};

/** Wydanie wycofano, więc nie blokujemy już gry. */
function withdraw() {
  if (state.release && state.step !== 'downloading') set({ release: null, step: 'idle', progress: 0 });
}

function offer(release: Release) {
  if (state.step === 'downloading') return;
  if (!isNewer(release, installed)) return withdraw();
  if (state.release?.versionCode === release.versionCode) return;
  set({ release, step: isDownloaded(release) ? 'ready' : 'idle', progress: 0 });
}

/** Po udanej aktualizacji plik instalacyjny tylko zajmuje miejsce. */
function removeOldFiles() {
  for (const item of Paths.cache.list()) {
    const code = item instanceof File && /^fluidia-(\d+)\.apk$/.exec(item.name)?.[1];
    if (code && Number(code) <= installed) item.delete();
  }
}

async function check() {
  if (Date.now() - lastCheck < CHECK_GAP_MS) return;
  lastCheck = Date.now();
  try {
    const response = await fetch(`${SITE_URL}/app/version.json`, { cache: 'no-store' });
    // Pliku nie ma, dopóki nie wydaliśmy nowej wersji albo gdy ją wycofaliśmy.
    if (response.status === 404) {
      await AsyncStorage.removeItem(KEY);
      return withdraw();
    }
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const release: unknown = await response.json();
    if (!isRelease(release)) throw new Error('Zły opis wersji');
    await AsyncStorage.setItem(KEY, JSON.stringify(release));
    offer(release);
  } catch (e) {
    lastCheck = 0;
    console.warn('Nie udało się sprawdzić nowej wersji', e);
  }
}

export function startUpdateChecks(): () => void {
  // O wersji poznanej wcześniej pamiętamy także bez internetu.
  AsyncStorage.getItem(KEY)
    .then((raw) => {
      const known: unknown = raw && JSON.parse(raw);
      if (isRelease(known)) offer(known);
      removeOldFiles();
    })
    .catch((e) => console.warn('Odczyt wersji nie powiódł się', e))
    .finally(check);
  const subscription = AppState.addEventListener('change', (next) => {
    if (next === 'active') check();
  });
  return () => subscription.remove();
}

/** Pobiera APK, jeśli jeszcze go nie ma, i otwiera systemowy instalator. */
export async function installUpdate() {
  const { release, step } = state;
  if (!release || step === 'downloading') return;
  try {
    if (!isDownloaded(release)) {
      set({ step: 'downloading', progress: 0 });
      let shown = 0;
      await File.downloadFileAsync(apkUrl(release.version), apkFile(release), {
        idempotent: true,
        onProgress: ({ bytesWritten }) => {
          const progress = Math.min(1, bytesWritten / release.size);
          if (progress - shown < 0.01) return;
          shown = progress;
          set({ progress });
        },
      });
      if (!isDownloaded(release)) {
        apkFile(release).delete();
        throw new Error('Plik jest niepełny');
      }
    }
    set({ step: 'ready', progress: 1 });
    // Android sam sprawdza, czy nowy plik ma ten sam podpis co zainstalowana gra.
    await startActivityAsync('android.intent.action.VIEW', {
      data: apkFile(release).contentUri,
      type: 'application/vnd.android.package-archive',
      flags: FLAG_GRANT_READ_URI_PERMISSION,
    });
  } catch (e) {
    console.warn('Aktualizacja nie powiodła się', e);
    set({ step: 'failed' });
  }
}
