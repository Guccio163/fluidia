import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Logo } from '../components/Logo';
import { Button, Screen } from '../components/ui';
import { GUEST_ENABLED } from '../config';
import { signInError, useStrings } from '../lib/i18n';
import { logIn } from '../state/account';
import { setActive, GUEST, useStore } from '../state/store';
import { color, font } from '../theme';

export default function Start() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signIn = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await logIn();
    } catch (e) {
      console.warn('Logowanie nie powiodło się', (e as { code?: string }).code ?? e);
      setError(signInError(e, t));
    }
    setBusy(false);
  };
  if (active) return <Redirect href="/home" />;
  return (
    <Screen>
      <View style={styles.hero}>
        <Logo />
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>
      <View style={styles.actions}>
        <Button label={busy ? t.signingIn : t.google} onPress={signIn} />
        {!!error && <Text accessibilityLiveRegion="polite" style={[styles.note, { color: color.text }]}>{error}</Text>}
        {GUEST_ENABLED && (
          <>
            <Button kind="secondary" label={t.guest} onPress={() => setActive(GUEST)} />
            <Text style={styles.note}>{t.guestNote}</Text>
          </>
        )}
        <Text accessibilityRole="link" onPress={() => router.push('/privacy')} style={[styles.note, styles.link]}>{t.privacy}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tagline: { fontFamily: font.regular, fontSize: 19, color: color.muted },
  actions: { padding: 24, gap: 12, width: '100%', maxWidth: 440, alignSelf: 'center' },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
  link: { textDecorationLine: 'underline', paddingVertical: 8 },
});
