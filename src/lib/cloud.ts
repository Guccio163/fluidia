import { deleteDoc, doc, getDoc, serverTimestamp, setDoc, type Firestore } from 'firebase/firestore/lite';
import { decodeResults, encodeResults, mergeProgress, sameProgress, type Progress } from '../game/progress';

const ref = (db: Firestore, uid: string) => doc(db, 'users', uid);

/**
 * Jeden odczyt i najwyżej jeden zapis. Zapis pomijamy, gdy w bazie jest już to samo.
 * Zwraca połączony postęp z obu miejsc.
 */
export async function syncProgress(db: Firestore, uid: string, local: Progress): Promise<{ merged: Progress; wrote: boolean }> {
  const snap = await getDoc(ref(db, uid));
  const data = snap.data();
  const remote: Progress | null = data ? { unlocked: data.unlocked, results: decodeResults(data.results) } : null;
  const merged = remote ? mergeProgress(local, remote) : local;
  if (remote && sameProgress(merged, remote)) return { merged, wrote: false };
  await setDoc(ref(db, uid), {
    unlocked: merged.unlocked,
    results: encodeResults(merged.results),
    updatedAt: serverTimestamp(),
  });
  return { merged, wrote: true };
}

export const deleteProgress = (db: Firestore, uid: string) => deleteDoc(ref(db, uid));
