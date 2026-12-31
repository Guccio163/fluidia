import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, where, writeBatch, type DocumentData, type Firestore,
} from 'firebase/firestore/lite';
import { mergeDaily, sameDaily, scoreOf, type DailyResult } from '../game/daily';
import { mergeProgress, sameProgress, type Progress } from '../game/progress';
import { isPlayer, type Player } from '../game/ranking';

/** Prywatny postęp gracza. */
const userRef = (db: Firestore, uid: string) => doc(db, 'users', uid);
/** Prywatny wynik ostatniego codziennego wyzwania. */
const dailyRef = (db: Firestore, uid: string) => doc(db, 'daily', uid);
/** Nick, poziom, seria i ostatni czas widoczne w rankingach. Dokument jest tylko u tych, którzy ustawili nick. */
const playerRef = (db: Firestore, uid: string) => doc(db, 'players', uid);

/** Reguły bazy nie pozwalają pobrać więcej naraz. */
export const RANKING_SIZE = 50;

export interface SyncResult {
  merged: Progress;
  nick: string | null;
  wrote: boolean;
}

/**
 * Czyta postęp i nick, a zapisuje najwyżej raz i tylko to, co się zmieniło.
 * Zwraca postęp połączony z obu miejsc.
 */
export async function syncProgress(db: Firestore, uid: string, local: Progress): Promise<SyncResult> {
  const [user, player] = await Promise.all([getDoc(userRef(db, uid)), getDoc(playerRef(db, uid))]);
  const data = user.data();
  const remote: Progress | null = data ? { unlocked: data.unlocked } : null;
  const merged = remote ? mergeProgress(local, remote) : local;
  const shown = player.data();
  const nick: string | null = shown?.nick ?? null;
  const newProgress = !remote || !sameProgress(merged, remote);
  const newLevel = !!shown && shown.level !== merged.unlocked;
  if (!newProgress && !newLevel) return { merged, nick, wrote: false };

  const batch = writeBatch(db);
  const update = { unlocked: merged.unlocked, updatedAt: serverTimestamp() };
  // Reguły bazy wymagają pola results z pierwszej wersji gry. Istniejącego nie zmieniamy.
  if (!remote) batch.set(userRef(db, uid), { ...update, results: '' });
  else if (newProgress) batch.set(userRef(db, uid), update, { merge: true });
  if (newLevel) batch.set(playerRef(db, uid), { level: merged.unlocked, updatedAt: serverTimestamp() }, { merge: true });
  await batch.commit();
  return { merged, nick, wrote: true };
}

const publicDaily = (r: DailyResult) => ({ streak: r.streak, score: scoreOf(r) });

/** Łączy wynik wyzwania z tym w bazie i zapisuje, jeśli coś się zmieniło, także we wpisie w rankingu. */
export async function syncDaily(db: Firestore, uid: string, local: DailyResult | null): Promise<DailyResult | null> {
  const [mine, player] = await Promise.all([getDoc(dailyRef(db, uid)), getDoc(playerRef(db, uid))]);
  const data = mine.data();
  const remote: DailyResult | null = data ? { day: data.day, ms: data.ms, streak: data.streak } : null;
  const merged = mergeDaily(local, remote);
  if (!merged) return null;
  const newResult = !sameDaily(merged, remote);
  const shown = player.data();
  const newEntry = !!shown && (shown.score !== scoreOf(merged) || shown.streak !== merged.streak);
  if (!newResult && !newEntry) return merged;
  const batch = writeBatch(db);
  if (newResult) batch.set(dailyRef(db, uid), { ...merged, updatedAt: serverTimestamp() });
  if (newEntry) batch.set(playerRef(db, uid), { ...publicDaily(merged), updatedAt: serverTimestamp() }, { merge: true });
  await batch.commit();
  return merged;
}

/** Pusty nick usuwa gracza z rankingu. Poziom i wynik wyzwania muszą zgadzać się z zapisanymi w bazie. */
export const saveNick = (db: Firestore, uid: string, nick: string | null, level: number, daily: DailyResult | null = null) =>
  nick
    ? setDoc(playerRef(db, uid), { nick, level, ...(daily ? publicDaily(daily) : {}), updatedAt: serverTimestamp() })
    : deleteDoc(playerRef(db, uid));

const toPlayer = (uid: string, d: DocumentData): Player => ({
  uid, nick: d.nick, level: d.level, ...(d.score ? { score: d.score, streak: d.streak } : {}),
});

export async function loadTopPlayers(db: Firestore): Promise<Player[]> {
  const snap = await getDocs(query(collection(db, 'players'), orderBy('level', 'desc'), limit(RANKING_SIZE)));
  return snap.docs.map((d) => toPlayer(d.id, d.data())).filter(isPlayer);
}

/** Najlepsze czasy z jednego dnia. Kto rozwiązał już wyzwanie z innego dnia, jest tylko na tamtej liście. */
export async function loadTopTimes(db: Firestore, day: number): Promise<Player[]> {
  const from = scoreOf({ day, ms: 0 });
  const snap = await getDocs(query(collection(db, 'players'), where('score', '>=', from), where('score', '<', scoreOf({ day: day + 1, ms: 0 })),
    orderBy('score'), limit(RANKING_SIZE)));
  return snap.docs.map((d) => toPlayer(d.id, d.data())).filter(isPlayer);
}

export async function deleteProgress(db: Firestore, uid: string) {
  const batch = writeBatch(db);
  batch.delete(playerRef(db, uid));
  batch.delete(dailyRef(db, uid));
  batch.delete(userRef(db, uid));
  await batch.commit();
}
