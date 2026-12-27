/** Uruchamiane przez `npm run test:firebase`, na lokalnym emulatorze. */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, serverTimestamp, setDoc,
} from 'firebase/firestore/lite';
import { describe, expect, it } from 'vitest';
import { deleteProgress, syncProgress } from '../../src/lib/cloud';
import { emptyProgress, type Progress } from '../../src/game/progress';

let n = 0;
async function player() {
  const app = initializeApp({ apiKey: 'demo', projectId: 'demo-fluidia' }, `p${++n}`);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
  const token = JSON.stringify({ sub: `g${Date.now()}${n}`, email: `p${n}@example.com`, email_verified: true });
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(token));
  return { db, uid: user.uid };
}
function guest() {
  const db = getFirestore(initializeApp({ apiKey: 'demo', projectId: 'demo-fluidia' }, `g${++n}`));
  connectFirestoreEmulator(db, '127.0.0.1', 8085);
  return db;
}
/** Cofa czas ostatniego zapisu z pominięciem reguł, żeby nie czekać minuty w teście. */
async function ageLastWrite(uid: string) {
  const url = `http://127.0.0.1:8085/v1/projects/demo-fluidia/databases/(default)/documents/users/${uid}?updateMask.fieldPaths=updatedAt`;
  const res = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { updatedAt: { timestampValue: new Date(Date.now() - 61_000).toISOString() } } }),
  });
  expect(res.ok).toBe(true);
}
const denied = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: 'permission-denied' });
const some: Progress = { unlocked: 4 };
const good = () => ({ unlocked: 2, results: 'l1-aa:3:5;', updatedAt: serverTimestamp() });

describe('synchronizacja', () => {
  it('łączy postęp z dwóch urządzeń i nie zapisuje bez potrzeby', async () => {
    const { db, uid } = await player();
    expect(await syncProgress(db, uid, some)).toEqual({ merged: some, wrote: true });
    // Drugie urządzenie, jeszcze puste: pobiera postęp i niczego nie zapisuje.
    expect(await syncProgress(db, uid, emptyProgress)).toEqual({ merged: some, wrote: false });
    await ageLastWrite(uid);
    const { merged, wrote } = await syncProgress(db, uid, { unlocked: 6 });
    expect(wrote).toBe(true);
    expect(merged).toEqual({ unlocked: 6 });
    expect((await getDoc(doc(db, 'users', uid))).data()?.unlocked).toBe(6);
  });
  it('zapisuje na koncie z pierwszej wersji gry i nie rusza jego starych wyników', async () => {
    const { db, uid } = await player();
    await setDoc(doc(db, 'users', uid), good());
    await ageLastWrite(uid);
    await syncProgress(db, uid, { unlocked: 9 });
    expect((await getDoc(doc(db, 'users', uid))).data()).toMatchObject({ unlocked: 9, results: 'l1-aa:3:5;' });
  });
  it('usuwa postęp', async () => {
    const { db, uid } = await player();
    await syncProgress(db, uid, some);
    await deleteProgress(db, uid);
    expect((await getDoc(doc(db, 'users', uid))).exists()).toBe(false);
  });
});

describe('reguły bazy', () => {
  it('gość nie czyta ani nie zapisuje niczego', async () => {
    const db = guest();
    await denied(getDoc(doc(db, 'users', 'x')));
    await denied(setDoc(doc(db, 'users', 'x'), good()));
    await denied(getDoc(doc(db, 'levels', 'x')));
  });
  it('gracz nie ma dostępu do cudzych danych ani do listy graczy', async () => {
    const one = await player();
    const two = await player();
    await syncProgress(one.db, one.uid, some);
    await denied(getDoc(doc(two.db, 'users', one.uid)));
    await denied(setDoc(doc(two.db, 'users', one.uid), good()));
    await denied(deleteDoc(doc(two.db, 'users', one.uid)));
    await denied(getDocs(collection(two.db, 'users')));
    await denied(setDoc(doc(two.db, 'inne', 'x'), good()));
  });
  it('odrzuca zapis częściej niż raz na minutę', async () => {
    const { db, uid } = await player();
    await setDoc(doc(db, 'users', uid), good());
    await denied(setDoc(doc(db, 'users', uid), { ...good(), unlocked: 3 }));
    await ageLastWrite(uid);
    await setDoc(doc(db, 'users', uid), { ...good(), unlocked: 3 });
  });
  it('nie pozwala cofnąć postępu', async () => {
    const { db, uid } = await player();
    await setDoc(doc(db, 'users', uid), { ...good(), unlocked: 9 });
    await ageLastWrite(uid);
    await denied(setDoc(doc(db, 'users', uid), good()));
  });
  it('odrzuca dane w złym kształcie', async () => {
    const { db, uid } = await player();
    const ref = doc(db, 'users', uid);
    await denied(setDoc(ref, { ...good(), plik: 'x' }));
    await denied(setDoc(ref, { ...good(), unlocked: 'dużo' }));
    await denied(setDoc(ref, { ...good(), unlocked: 999999 }));
    await denied(setDoc(ref, { ...good(), results: 'cokolwiek' }));
    await denied(setDoc(ref, { ...good(), results: 'l1-aa:3:5;'.repeat(10_001) }));
    await denied(setDoc(ref, { ...good(), updatedAt: new Date(0) }));
    await denied(setDoc(ref, { unlocked: 2, updatedAt: serverTimestamp() }));
  });
  it('przyjmuje duży, ale poprawny postęp', async () => {
    const { db, uid } = await player();
    await setDoc(doc(db, 'users', uid), { ...good(), results: 'l1000-abcdefg:3:120;'.repeat(2000) });
  });
});
