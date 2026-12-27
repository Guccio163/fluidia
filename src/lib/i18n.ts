import { getLocales } from 'expo-localization';
import { useStore } from '../state/store';

const pl = {
  tagline: 'Przelewaj, układaj, oddychaj.',
  google: 'Zaloguj przez Google',
  signingIn: 'Logowanie…',
  offline: 'Brak połączenia z internetem. Spróbuj ponownie za chwilę.',
  popupBlocked: 'Przeglądarka zablokowała okno logowania. Zezwól na wyskakujące okna i spróbuj ponownie.',
  signInFailed: 'Logowanie nie powiodło się. Spróbuj ponownie.',
  privacy: 'Polityka prywatności',
  account: 'Konto Google',
  logOut: 'Wyloguj się',
  deleteAccount: 'Usuń konto',
  deleteText: 'Usuniemy Twoje konto i cały postęp, także z tego urządzenia. Tego nie da się cofnąć. Google poprosi o ponowne zalogowanie.',
  deleteConfirm: 'Usuń na zawsze',
  deleteFailed: 'Nie udało się usunąć konta. Spróbuj ponownie.',
  cancel: 'Anuluj',
  tester: 'Graj jako tester',
  testerNote: 'Postęp zostaje tylko na tym urządzeniu.',
  levels: 'Poziomy',
  play: 'Graj',
  level: 'Poziom',
  moves: 'Ruchy',
  hard: 'Trudny',
  expert: 'Bardzo trudny',
  undo: 'Cofnij',
  vial: 'Fiolka',
  addVial: 'Dodaj pustą fiolkę',
  restart: 'Od nowa',
  tutorial: 'Dotknij fiolki, a potem drugiej, żeby przelać kolor.',
  tutorial2: 'Kolor wlejesz na ten sam kolor albo do pustej fiolki.',
  hiddenTip: 'Zakryte warstwy zobaczysz, gdy znajdą się na wierzchu.',
  won: 'Brawo!',
  next: 'Dalej',
  again: 'Jeszcze raz',
  stuck: 'Brak dobrych ruchów',
  stuckText: 'Cofnij ruch, dodaj pustą fiolkę albo zacznij od nowa.',
  settings: 'Ustawienia',
  sound: 'Dźwięki',
  vibration: 'Wibracje',
  symbols: 'Symbole na kolorach',
  symbolsNote: 'Ułatwiają rozróżnianie kolorów.',
  language: 'Język',
  auto: 'Auto',
  signOut: 'Wróć do ekranu startowego',
  back: 'Wróć',
  locked: 'Zablokowany',
  layers: 'warstw',
  empty: 'pusta',
  hiddenLayer: 'zakryta warstwa',
  allDone: 'To już wszystkie poziomy. Nowe pojawią się wkrótce.',
};

const en: typeof pl = {
  tagline: 'Pour, sort, breathe.',
  google: 'Sign in with Google',
  signingIn: 'Signing in…',
  offline: 'No internet connection. Try again in a moment.',
  popupBlocked: 'Your browser blocked the sign-in window. Allow pop-ups and try again.',
  signInFailed: 'Sign-in failed. Please try again.',
  privacy: 'Privacy policy',
  account: 'Google account',
  logOut: 'Sign out',
  deleteAccount: 'Delete account',
  deleteText: 'This deletes your account and all progress, also on this device. It cannot be undone. Google will ask you to sign in again.',
  deleteConfirm: 'Delete forever',
  deleteFailed: 'The account could not be deleted. Please try again.',
  cancel: 'Cancel',
  tester: 'Play as a tester',
  testerNote: 'Progress stays on this device only.',
  levels: 'Levels',
  play: 'Play',
  level: 'Level',
  moves: 'Moves',
  hard: 'Hard',
  expert: 'Very hard',
  undo: 'Undo',
  vial: 'Vial',
  addVial: 'Add an empty vial',
  restart: 'Restart',
  tutorial: 'Tap a vial, then another one, to pour the color.',
  tutorial2: 'Pour onto the same color or into an empty vial.',
  hiddenTip: 'Covered layers show their color once they reach the top.',
  won: 'Well done!',
  next: 'Next',
  again: 'Play again',
  stuck: 'No good moves left',
  stuckText: 'Undo a move, add an empty vial or start over.',
  settings: 'Settings',
  sound: 'Sounds',
  vibration: 'Vibration',
  symbols: 'Symbols on colors',
  symbolsNote: 'Makes colors easier to tell apart.',
  language: 'Language',
  auto: 'Auto',
  signOut: 'Back to the start screen',
  back: 'Back',
  locked: 'Locked',
  layers: 'layers',
  empty: 'empty',
  hiddenLayer: 'covered layer',
  allDone: 'That was the last level. New ones are coming soon.',
};

export type Strings = typeof pl;
const deviceLanguage = getLocales()[0]?.languageCode === 'pl' ? 'pl' : 'en';

export function useLanguage(): 'pl' | 'en' {
  const choice = useStore((s) => s.settings.language);
  return choice === 'auto' ? deviceLanguage : choice;
}

export const useStrings = (): Strings => (useLanguage() === 'pl' ? pl : en);

/** Zamienia błąd logowania na zdanie dla gracza. */
export function signInError(e: unknown, t: Strings): string {
  const code = (e as { code?: string }).code;
  if (code === 'auth/network-request-failed') return t.offline;
  if (code === 'auth/popup-blocked') return t.popupBlocked;
  return t.signInFailed;
}
