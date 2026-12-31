import { deleteUser, onAuthStateChanged, signOut } from 'firebase/auth';
import { AppState } from 'react-native';
import { deleteProgress, loadTopPlayers, loadTopTimes, saveNick, syncDaily, syncProgress } from '../lib/cloud';
import { auth, db } from '../lib/firebase';
import { confirmIdentity, signInWithGoogle, signOutOfGoogle } from '../lib/google';
import { dayOf, mergeDaily, sameDaily, type DailyResult } from '../game/daily';
import type { Player } from '../game/ranking';
import { mergeProgress, sameProgress } from '../game/progress';
import { dailyOf, enterAccount, forgetProfile, getState, progressOf, setActive, setDaily, setNick, setProgress, subscribe, GUEST } from './store';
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

/** Wynik wyzwania, o którym wiemy, że jest już w bazie. */
let syncedDaily: { uid: string; daily: DailyResult | null } | null = null;
let dailyRunning: Promise<void> | null = null;
let dailyTimer: ReturnType<typeof setTimeout> | null = null;
let dailyFailures = 0;
/** Reguły przyjmują wpis najwyżej co 10 s, a po błędzie próbujemy coraz rzadziej. */
const DAILY_RETRY_MS = [12_000, 60_000, 5 * 60_000, 30 * 60_000];

/** Zapisuje wynik wyzwania od razu, osobno od postępu, żeby błąd jednego nie zatrzymał drugiego. */
function saveDaily(uid: string): Promise<void> {
  dailyRunning ??= (async () => {
    try {
      await running;
      const local = dailyOf(uid);
      // Dzień z przyszłości to przestawiony zegar; baza i tak by go odrzuciła.
      const daily = await syncDaily(db, uid, local && local.day <= dayOf(new Date()) + 1 ? local : null);
      syncedDaily = { uid, daily };
      dailyFailures = 0;
      times = null;
      if (daily && getState().active === uid) setDaily(uid, mergeDaily(dailyOf(uid), daily)!);
    } catch (e) {
      console.warn('Zapis wyzwania nie powiódł się', (e as { code?: string }).code ?? e);
      retryDaily(DAILY_RETRY_MS[Math.min(dailyFailures++, DAILY_RETRY_MS.length - 1)]);
    } finally {
      dailyRunning = null;
    }
  })();
  return dailyRunning;
}

function retryDaily(ms: number) {
  dailyTimer ??= setTimeout(() => {
    dailyTimer = null;
    const uid = accountId();
    if (uid) saveDaily(uid);
  }, ms);
}

/** Po rozwiązaniu wyzwania wysyła nowy wynik, jeśli nie czekamy już na kolejną próbę. */
function watchDaily() {
  const uid = accountId();
  if (!uid || dailyRunning || dailyTimer || syncedDaily?.uid !== uid) return;
  if (!sameDaily(dailyOf(uid), syncedDaily.daily)) saveDaily(uid);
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
      saveDaily(user.uid);
    }
  });
  const offStore = subscribe(() => {
    schedule();
    watchDaily();
  });
  const appState = AppState.addEventListener('change', (next) => {
    if (next !== 'active') schedule(true);
  });
  return () => {
    offAuth();
    offStore();
    appState.remove();
  };
}

function forgetDailySync() {
  syncedDaily = null;
  dailyFailures = 0;
  if (dailyTimer) clearTimeout(dailyTimer);
  dailyTimer = null;
}

/** Zwraca false, gdy gracz zrezygnował. */
export async function logIn(): Promise<boolean> {
  const user = await signInWithGoogle();
  if (!user) return false;
  clock = freshClock();
  enterAccount(user.uid);
  await sync(user.uid);
  // Wynik z innego urządzenia musi być znany, zanim gracz zacznie dzisiejsze wyzwanie.
  await saveDaily(user.uid);
  return true;
}

export async function logOut() {
  const uid = accountId();
  if (uid && isDirty(uid) && waitBeforeSync(clock, Date.now(), true) === 0) await sync(uid);
  if (uid && !(syncedDaily?.uid === uid && sameDaily(dailyOf(uid), syncedDaily.daily))) await saveDaily(uid);
  setActive(null);
  synced = null;
  forgetDailySync();
  await Promise.allSettled([signOut(auth), signOutOfGoogle()]);
}

/** Usuwa postęp z bazy, konto i dane na urządzeniu. Zwraca false, gdy gracz zrezygnował. */
export async function deleteAccount(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) throw new Error('Brak zalogowanego konta');
  // Firebase wymaga świeżego logowania, więc potwierdzamy je, zanim cokolwiek skasujemy.
  if (!(await confirmIdentity(user))) return false;
  await running;
  await dailyRunning;
  setActive(null);
  try {
    await deleteProgress(db, user.uid);
    await deleteUser(user);
  } catch (e) {
    setActive(user.uid);
    throw e;
  }
  synced = null;
  forgetDailySync();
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
  await dailyRunning;
  await saveNick(db, uid, nick, synced.progress.unlocked, syncedDaily?.uid === uid ? syncedDaily.daily : null);
  clock = { ...clock, lastWrite: Date.now() };
  setNick(uid, nick);
  ranking = null;
  times = null;
}

/** Każde pobranie to do 50 odczytów z dziennego limitu, więc przez kilka minut pokazujemy to samo. */
const RANKING_TTL_MS = 5 * 60_000;
let ranking: { at: number; players: Player[] } | null = null;

export async function getTopPlayers(): Promise<Player[]> {
  if (!ranking || Date.now() - ranking.at > RANKING_TTL_MS) ranking = { at: Date.now(), players: await loadTopPlayers(db) };
  return ranking.players;
}

const TIMES_TTL_MS = 60_000;
let times: { at: number; day: number; players: Player[] } | null = null;

export async function getTopTimes(day: number): Promise<Player[]> {
  await dailyRunning;
  if (times?.day !== day || Date.now() - times.at > TIMES_TTL_MS) times = { at: Date.now(), day, players: await loadTopTimes(db, day) };
  return times.players;
}

export const accountEmail = () => auth.currentUser?.email ?? null;
