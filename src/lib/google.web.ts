import {
  GoogleAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup, signInWithCredential, signInWithPopup, type User,
} from 'firebase/auth';
import { EMULATOR_HOST } from '../config';
import { auth } from './firebase';

const provider = () => new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' });

const cancelled = (e: unknown) =>
  ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes((e as { code?: string }).code ?? '');

/** Zmyślone konto, które przyjmuje tylko lokalny emulator. */
const testCredential = () =>
  GoogleAuthProvider.credential('{"sub":"test","email":"gracz@example.com","email_verified":true}');

/** Zwraca null, gdy gracz zamknął okno logowania. */
export async function signInWithGoogle(): Promise<User | null> {
  if (EMULATOR_HOST) return (await signInWithCredential(auth, testCredential())).user;
  try {
    return (await signInWithPopup(auth, provider())).user;
  } catch (e) {
    if (cancelled(e)) return null;
    throw e;
  }
}

export async function confirmIdentity(user: User): Promise<boolean> {
  if (EMULATOR_HOST) return !!(await reauthenticateWithCredential(user, testCredential()));
  try {
    await reauthenticateWithPopup(user, provider());
    return true;
  } catch (e) {
    if (cancelled(e)) return false;
    throw e;
  }
}

export const signOutOfGoogle = async () => {};
