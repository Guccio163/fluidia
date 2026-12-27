import {
  GoogleAuthProvider, reauthenticateWithCredential, signInWithCredential, type User,
} from 'firebase/auth';
import { GoogleOneTapSignIn, isErrorWithCode, isSuccessResponse, statusCodes } from 'react-native-nitro-google-signin';
import { EMULATOR_HOST, GOOGLE_WEB_CLIENT_ID } from '../config';
import { auth } from './firebase';

let configured = false;

async function askForCredential() {
  // Zmyślone konto, które przyjmuje tylko lokalny emulator Firebase.
  if (EMULATOR_HOST) return GoogleAuthProvider.credential('{"sub":"test","email":"gracz@example.com","email_verified":true}');
  if (!configured) {
    GoogleOneTapSignIn.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });
    configured = true;
  }
  try {
    await GoogleOneTapSignIn.checkPlayServices();
    const response = await GoogleOneTapSignIn.presentExplicitSignIn();
    if (!isSuccessResponse(response) || !response.data.idToken) return null;
    return GoogleAuthProvider.credential(response.data.idToken);
  } catch (e) {
    if (isErrorWithCode(e) && e.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw e;
  }
}

/** Zwraca null, gdy gracz zamknął okno logowania. */
export async function signInWithGoogle(): Promise<User | null> {
  const credential = await askForCredential();
  return credential && (await signInWithCredential(auth, credential)).user;
}

export async function confirmIdentity(user: User): Promise<boolean> {
  const credential = await askForCredential();
  if (!credential) return false;
  await reauthenticateWithCredential(user, credential);
  return true;
}

export const signOutOfGoogle = async () => {
  if (configured) await GoogleOneTapSignIn.signOut();
};
