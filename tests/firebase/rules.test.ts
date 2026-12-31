/** Uruchamiane przez `npm run test:firebase`, na lokalnym emulatorze. */
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, limit, query, serverTimestamp, setDoc,
} from 'firebase/firestore/lite';
import { describe, expect, it } from 'vitest';
import { deleteProgress, loadTopPlayers, loadTopTimes, saveNick, syncDaily, syncProgress } from '../../src/lib/cloud';
import { dayOf, scoreOf } from '../../src/game/daily';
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
async function ageLastWrite(uid: string, kind = 'users') {
  const url = `http://127.0.0.1:8085/v1/projects/demo-fluidia/databases/(default)/documents/${kind}/${uid}?updateMask.fieldPaths=updatedAt`;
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
    expect(await syncProgress(db, uid, some)).toEqual({ merged: some, nick: null, wrote: true });
    // Drugie urządzenie, jeszcze puste: pobiera postęp i niczego nie zapisuje.
    expect(await syncProgress(db, uid, emptyProgress)).toEqual({ merged: some, nick: null, wrote: false });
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

describe('ranking', () => {
  const joined = async (nick: string, unlocked: number) => {
    const p = await player();
    await syncProgress(p.db, p.uid, { unlocked });
    await saveNick(p.db, p.uid, nick, unlocked);
    return p;
  };
  it('pokazuje nicki od najwyższego poziomu i idzie za postępem', async () => {
    const one = await joined('Żółta Łódź', 4000);
    const two = await joined('Bąbel_2', 4100);
    const mine = (list: { uid: string }[]) => list.filter((p) => [one.uid, two.uid].includes(p.uid));
    expect(mine(await loadTopPlayers(one.db))).toEqual([
      { uid: two.uid, nick: 'Bąbel_2', level: 4100 }, { uid: one.uid, nick: 'Żółta Łódź', level: 4000 },
    ]);
    await ageLastWrite(one.uid);
    await ageLastWrite(one.uid, 'players');
    expect(await syncProgress(one.db, one.uid, { unlocked: 4200 })).toMatchObject({ nick: 'Żółta Łódź', wrote: true });
    expect(mine(await loadTopPlayers(two.db))[0]).toEqual({ uid: one.uid, nick: 'Żółta Łódź', level: 4200 });
  });
  it('nie przyjmuje zawyżonego poziomu, złego nicku ani cudzego wpisu', async () => {
    const { db, uid } = await player();
    await denied(saveNick(db, uid, 'Bez postępu', 1));
    await syncProgress(db, uid, some);
    await denied(saveNick(db, uid, 'Oszust', 5));
    for (const nick of ['ab', 'a'.repeat(17), ' abc', 'abc ', '<b>x</b>', 'a\nb', '😀😀😀']) await denied(saveNick(db, uid, nick, 4));
    await denied(setDoc(doc(db, 'players', uid), { nick: 'Dobry', level: 4, updatedAt: serverTimestamp(), email: 'x' }));
    await saveNick(db, uid, 'Dobry', 4);
    await denied(saveNick(db, uid, 'Za szybko', 4));
    const other = await player();
    await denied(saveNick(other.db, uid, 'Podmiana', 4));
    await denied(deleteDoc(doc(other.db, 'players', uid)));
  });
  it('gość nie widzi rankingu, a gracz nie pobierze całej bazy', async () => {
    const { db } = await player();
    await denied(loadTopPlayers(guest()));
    await denied(getDocs(collection(db, 'players')));
    await denied(getDocs(query(collection(db, 'players'), limit(51))));
  });
  it('nick da się usunąć, a usunięcie konta kasuje też wpis', async () => {
    const { db, uid } = await joined('Na chwilę', 7);
    await saveNick(db, uid, null, 7);
    expect((await getDoc(doc(db, 'players', uid))).exists()).toBe(false);
    await saveNick(db, uid, 'Znowu ja', 7);
    await deleteProgress(db, uid);
    expect((await getDoc(doc(db, 'players', uid))).exists()).toBe(false);
    expect((await getDoc(doc(db, 'users', uid))).exists()).toBe(false);
  });
});

describe('codzienne wyzwanie', () => {
  const today = dayOf(new Date());
  const row = (day: number, ms: number, streak: number) => ({ day, ms, streak, updatedAt: serverTimestamp() });
  const mine = (db: Awaited<ReturnType<typeof player>>['db'], uid: string) => doc(db, 'daily', uid);

  it('zapisuje wynik, pokazuje go w obu rankingach i zachowuje przy zmianie poziomu', async () => {
    const { db, uid } = await player();
    await syncProgress(db, uid, some);
    expect(await syncDaily(db, uid, { day: today, ms: 61_000, streak: 1 })).toMatchObject({ ms: 61_000 });
    await saveNick(db, uid, 'Szybka Kropla', 4, { day: today, ms: 61_000, streak: 1 });
    const find = (l: { uid: string }[]) => l.find((p) => p.uid === uid);
    expect(find(await loadTopTimes(db, today))).toMatchObject({ nick: 'Szybka Kropla', score: scoreOf({ day: today, ms: 61_000 }), streak: 1 });
    expect(find(await loadTopTimes(db, today + 1))).toBeUndefined();
    await ageLastWrite(uid);
    await ageLastWrite(uid, 'players');
    await syncProgress(db, uid, { unlocked: 4300 });
    expect(find(await loadTopPlayers(db))).toMatchObject({ level: 4300, streak: 1 });
  });
  it('przedłuża serię na innym urządzeniu i poprawia wpis w rankingu', async () => {
    const { db, uid } = await player();
    await syncProgress(db, uid, some);
    const day = Math.max(today, 20819);
    // Dzień wcześniejszy mieści się w dobie na dosłanie wyniku.
    await syncDaily(db, uid, { day: day - 1, ms: 50_000, streak: 1 });
    await saveNick(db, uid, 'Seryjna', 4, { day: day - 1, ms: 50_000, streak: 1 });
    await ageLastWrite(uid, 'daily');
    await ageLastWrite(uid, 'players');
    expect(await syncDaily(db, uid, { day, ms: 40_000, streak: 1 })).toEqual({ day, ms: 40_000, streak: 2 });
    expect((await getDoc(doc(db, 'players', uid))).data()).toMatchObject({ nick: 'Seryjna', streak: 2, score: scoreOf({ day, ms: 40_000 }) });
    // Drugie urządzenie bez wyniku tylko go pobiera.
    expect(await syncDaily(db, uid, null)).toEqual({ day, ms: 40_000, streak: 2 });
  });
  it('odrzuca wyniki z innych dni, niemożliwe czasy i zawyżone serie', async () => {
    const { db, uid } = await player();
    for (const bad of [row(today + 3, 60_000, 1), row(today - 4, 60_000, 1), row(today, 2_999, 1), row(today, 1e8, 1), row(today, 60_000, 0), row(today, 60_000, today - 20816)])
      await denied(setDoc(mine(db, uid), bad));
    await denied(setDoc(mine(db, uid), { ...row(today, 60_000, 1), plik: 'x' }));
    await setDoc(mine(db, uid), row(today, 60_000, 1));
    await ageLastWrite(uid, 'daily');
    await denied(setDoc(mine(db, uid), row(today, 70_000, 1)));
    await setDoc(mine(db, uid), row(today, 50_000, 1));
  });
  it('wpis w rankingu musi zgadzać się z wynikiem, a cudzego wyniku nie widać', async () => {
    const { db, uid } = await player();
    await syncProgress(db, uid, some);
    await denied(saveNick(db, uid, 'Bez wyniku', 4, { day: today, ms: 60_000, streak: 1 }));
    await syncDaily(db, uid, { day: today, ms: 60_000, streak: 1 });
    await denied(saveNick(db, uid, 'Oszust', 4, { day: today, ms: 5_000, streak: 1 }));
    const other = await player();
    await denied(getDoc(mine(other.db, uid)));
    await denied(setDoc(mine(other.db, uid), row(today, 4_000, 1)));
    await denied(getDoc(mine(guest(), uid)));
    await deleteProgress(db, uid);
    expect((await getDoc(mine(db, uid))).exists()).toBe(false);
  });
});
