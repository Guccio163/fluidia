import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { signInError, useStrings } from '../lib/i18n';
import { logIn } from '../state/account';
import { color, font } from '../theme';
import { Button } from './ui';

/** Logowanie razem z komunikatem o błędzie. Postęp gościa przechodzi na konto. */
export function GoogleButton({ kind }: { kind?: 'primary' | 'secondary' }) {
  const t = useStrings();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => void (mounted.current = false);
  }, []);
  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await logIn();
    } catch (e) {
      console.warn('Logowanie nie powiodło się', (e as { code?: string }).code ?? e);
      if (mounted.current) setError(signInError(e, t));
    }
    if (mounted.current) setBusy(false);
  };
  return (
    <>
      <Button kind={kind} label={busy ? t.signingIn : t.google} style={styles.button} onPress={signIn} />
      {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
    </>
  );
}

const styles = StyleSheet.create({
  button: { alignSelf: 'stretch' },
  error: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.text, textAlign: 'center' },
});
