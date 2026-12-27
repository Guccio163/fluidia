import { deleteUser, onAuthStateChanged, signOut } from 'firebase/auth';
import { AppState } from 'react-native';
import { deleteProgress, loadTopPlayers, saveNick, syncProgress } from '../lib/cloud';
import { auth, db } from '../lib/firebase';
import { confirmIdentity, signInWithGoogle, signOutOfGoogle } from '../lib/google';
import type { Player } from '../game/ranking';
import { mergeProgress, sameProgress } from '../game/progress';
import { enterAccount, forgetProfile, getState, progressOf, setActive, setNick, setProgress, subscribe, GUEST } from './store';
import { waitBeforeSync, type SyncClock } from './syncSchedule';

const freshClock = (): SyncClock => ({ lastWrite: 0, failures: 0, lastFailure: 0 });
let clock = freshClock();
let timer: ReturnType<typeof setTimeout> | null = null;
let running: Promise<void> | null = null;
/** Postęp, o którym wiemy, że jest już w bazie. */
let synced: { uid: string; progress: ReturnType<typeof progressOf> } | null = null;

const accountId = () => {
  const { active } = getState();
  return active && active !== GUEST && auth.currentUser?.uid === active ? active : null;
};

const isDirty = (uid: string) => synced?.uid !== uid || !sameProgress(synced.progress, progressOf(uid));

function sync(uid: string): Promise<void> {
  running ??= (async () => {
    try {
      const { merged, nick, wrote } = await syncProgress(db, uid, progressOf(uid));
      synced = { uid, progress: merged };
      clock = { ...clock, failures: 0, lastWrite: wrote ? Date.now() : clock.lastWrite };
      // W trakcie zapisu gracz mógł ukończyć kolejny poziom albo usunąć konto.
      if (getState().active === uid) {
        setNick(uid, nick);
        const next = mergeProgress(progressOf(uid), merged);
        if (!sameProgress(next, progressOf(uid))) setProgress(uid, next);
      }
    } catch (e) {
      clock = { ...clock, failures: clock.failures + 1, lastFailure: Date.now() };
      console.warn('Synchronizacja nie powiodła się', (e as { code?: string }).code ?? e);
    } finally {
      running = null;
    }
  })();
  return running;
}

/** Zbiera zmiany i wysyła je razem, zamiast łączyć się po każdym poziomie. */
function schedule(urgent = false) {
  const uid = accountId();
  if (!uid || !isDirty(uid)) return;
  const wait = waitBeforeSync(clock, Date.now(), urgent);
  if (urgent && wait === 0) {
    if (timer) clearTimeout(timer);
    timer = null;
    sync(uid).then(() => schedule());
    return;
  }
  timer ??= setTimeout(() => {
    timer = null;
    const id = accountId();
    if (id && isDirty(id)) sync(id).then(() => schedule());
  }, wait);
}

/** Uruchamiane raz przy starcie gry. */
export function startAccount(): () => void {
  let started = false;
  const offAuth = onAuthStateChanged(auth, (user) => {
    const { active } = getState();
    if (!user) {
      // Sesja wygasła albo konto usunięto gdzie indziej. Postęp zostaje na urządzeniu.
      if (active && active !== GUEST) setActive(null);
      return;
    }
    if (active === user.uid && !started) {
      started = true;
      sync(user.uid).then(() => schedule());
    }
  });
  const offStore = subscribe(() => schedule());
  const appState = AppState.addEventListener('change', (next) => {
    if (next !== 'active') schedule(true);
  });
  return () => {
    offAuth();
    offStore();
    appState.remove();
  };
}

/** Zwraca false, gdy gracz zrezygnował. */
export async function logIn(): Promise<boolean> {
  const user = await signInWithGoogle();
  if (!user) return false;
  clock = freshClock();
  enterAccount(user.uid);
  await sync(user.uid);
  return true;
}

export async function logOut() {
  const uid = accountId();
  if (uid && isDirty(uid) && waitBeforeSync(clock, Date.now(), true) === 0) await sync(uid);
  setActive(null);
  synced = null;
  await Promise.allSettled([signOut(auth), signOutOfGoogle()]);
}

/** Usuwa postęp z bazy, konto i dane na urządzeniu. Zwraca false, gdy gracz zrezygnował. */
export async function deleteAccount(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('Brak zalogowanego konta');
  // Firebase wymaga świeżego logowania, więc potwierdzamy je, zanim cokolwiek skasujemy.
  if (!(await confirmIdentity(user))) return false;
  await running;
  setActive(null);
  try {
    await deleteProgress(db, user.uid);
    await deleteUser(user);
  } catch (e) {
    setActive(user.uid);
    throw e;
  }
  synced = null;
  forgetProfile(user.uid);
  await signOutOfGoogle().catch(() => {});
  return true;
}

/** Zapisuje nick w rankingu, a null usuwa z niego gracza. */
export async function changeNick(nick: string | null) {
  const uid = accountId();
  if (!uid) throw new Error('Brak zalogowanego konta');
  await running;
  // Poziom w rankingu musi być taki jak w bazie, więc najpierw wysyłamy zaległy postęp.
  if (isDirty(uid) && waitBeforeSync(clock, Date.now(), true) === 0) await sync(uid);
  if (synced?.uid !== uid) throw new Error('Postęp nie jest jeszcze zapisany w bazie');
  await saveNick(db, uid, nick, synced.progress.unlocked);
  clock = { ...clock, lastWrite: Date.now() };
  setNick(uid, nick);
  ranking = null;
}

/** Każde pobranie to do 50 odczytów z dziennego limitu, więc przez kilka minut pokazujemy to samo. */
const RANKING_TTL_MS = 5 * 60_000;
let ranking: { at: number; players: Player[] } | null = null;

export async function getTopPlayers(): Promise<Player[]> {
  if (!ranking || Date.now() - ranking.at > RANKING_TTL_MS) ranking = { at: Date.now(), players: await loadTopPlayers(db) };
  return ranking.players;
}

export const accountEmail = () => auth.currentUser?.email ?? null;
