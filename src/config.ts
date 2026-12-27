import { Platform } from 'react-native';

/** Konfiguracja Firebase. Nie jest tajna: danych pilnują reguły w firestore.rules. */
export const firebaseConfig = {
  // Klucz strony działa tylko pod adresem gry, więc aplikacja na telefon ma osobny.
  apiKey:
    Platform.OS === 'web' ? 'AIzaSyDPZIuKlaj50pVXf-ltgtgd6o6BDqttYaw' : 'AIzaSyCVbdzeoeUKg6Sg_TzThCV_SB-rIhUMZDM',
  authDomain: 'fluidia-a3857.firebaseapp.com',
  projectId: 'fluidia-a3857',
  storageBucket: 'fluidia-a3857.firebasestorage.app',
  messagingSenderId: '754147398349',
  appId: '1:754147398349:web:2ef2e836aea9d4c5a50f84',
};

export const GOOGLE_WEB_CLIENT_ID = '754147398349-msgvhlnfpdg1d83puspevg28fdvhp7p1.apps.googleusercontent.com';

/** Adres lokalnego emulatora Firebase, tylko do testów (np. "localhost"). */
export const EMULATOR_HOST = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR ?? '';

/** Bez konta można grać tylko w przeglądarce. Aplikacja na telefon wymaga logowania. */
export const GUEST_ENABLED = Platform.OS === 'web';

export const SITE_URL = 'https://guccio163.github.io/fluidia';
export const RELEASES_URL = 'https://github.com/Guccio163/fluidia/releases';
export const apkUrl = (version: string) => `${RELEASES_URL}/download/v${version}/fluidia.apk`;
/** E-mail w polityce prywatności. Pusty = kontakt przez zgłoszenia w repozytorium. */
export const CONTACT_EMAIL = '';
export const ISSUES_URL = 'https://github.com/Guccio163/fluidia/issues';
