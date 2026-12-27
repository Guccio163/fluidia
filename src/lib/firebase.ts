import { getApps, initializeApp } from 'firebase/app';
import { connectAuthEmulator } from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore/lite';
import { EMULATOR_HOST, firebaseConfig } from '../config';
import { createAuth } from './createAuth';

const app = getApps()[0] ?? initializeApp(EMULATOR_HOST ? { ...firebaseConfig, projectId: 'demo-fluidia' } : firebaseConfig);

export const auth = createAuth(app);
/** Wersja "lite" nie utrzymuje połączenia ani nasłuchu, więc zużywa tylko to, o co poprosimy. */
export const db = getFirestore(app);

if (EMULATOR_HOST) {
  connectAuthEmulator(auth, `http://${EMULATOR_HOST}:9099`, { disableWarnings: true });
  connectFirestoreEmulator(db, EMULATOR_HOST, 8085);
}
