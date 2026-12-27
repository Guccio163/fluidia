import { Redirect } from 'expo-router';

/** Stare i błędne adresy prowadzą na początek gry. */
export default function NotFound() {
  return <Redirect href="/" />;
}
