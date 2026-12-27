import {
  collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore/lite';
import { mergeProgress, sameProgress, type Progress } from '../game/progress';
import { isPlayer, type Player } from '../game/ranking';

/** Prywatny postęp gracza. */
const userRef = (db: Firestore, uid: string) => doc(db, 'users', uid);
/** Nick i poziom widoczne w rankingu. Dokument jest tylko u tych, którzy ustawili nick. */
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
  if (newLevel) batch.set(playerRef(db, uid), { nick, level: merged.unlocked, updatedAt: serverTimestamp() });
  await batch.commit();
  return { merged, nick, wrote: true };
}

/** Pusty nick usuwa gracza z rankingu. Poziom musi zgadzać się z zapisanym postępem. */
export const saveNick = (db: Firestore, uid: string, nick: string | null, level: number) =>
  nick
    ? setDoc(playerRef(db, uid), { nick, level, updatedAt: serverTimestamp() })
    : deleteDoc(playerRef(db, uid));

export async function loadTopPlayers(db: Firestore): Promise<Player[]> {
  const snap = await getDocs(query(collection(db, 'players'), orderBy('level', 'desc'), limit(RANKING_SIZE)));
  return snap.docs.map((d) => ({ uid: d.id, nick: d.data().nick, level: d.data().level })).filter(isPlayer);
}

export async function deleteProgress(db: Firestore, uid: string) {
  const batch = writeBatch(db);
  batch.delete(playerRef(db, uid));
  batch.delete(userRef(db, uid));
  await batch.commit();
}
