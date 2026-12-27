import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '../components/ui';
import { Vial } from '../components/Vial';
import { TESTER_ENABLED } from '../config';
import { signInError, useStrings } from '../lib/i18n';
import { logIn } from '../state/account';
import { setActive, TESTER, useStore } from '../state/store';
import { color, font } from '../theme';

const cells = (...colors: number[]) => colors.map((c) => ({ color: c, hidden: false }));
const SHOWCASE = [cells(4, 4, 6), cells(1, 1, 1, 1), cells(3, 2, 5, 0), cells(7, 7)];
const SIZE = { w: 50, h: 182, unit: 39, head: 23 };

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
  if (active) return <Redirect href="/levels" />;
  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.vials}>
          {SHOWCASE.map((c, i) => (
            <View key={i} style={{ width: SIZE.w, height: SIZE.h }}>
              <Vial cells={c} capacity={4} size={SIZE} x={0} y={0} selected={i === 2} complete={i === 1}
                symbols={false} shakeKey={0} job={null} />
            </View>
          ))}
        </View>
        <Text accessibilityRole="header" style={styles.name}>Fluidia</Text>
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>
      <View style={styles.actions}>
        <Button label={busy ? t.signingIn : t.google} onPress={signIn} />
        {!!error && <Text accessibilityLiveRegion="polite" style={[styles.note, { color: color.text }]}>{error}</Text>}
        {TESTER_ENABLED && (
          <>
            <Button kind="secondary" label={t.tester} onPress={() => setActive(TESTER)} />
            <Text style={styles.note}>{t.testerNote}</Text>
          </>
        )}
        <Text accessibilityRole="link" onPress={() => router.push('/privacy')} style={[styles.note, styles.link]}>{t.privacy}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  vials: { flexDirection: 'row', gap: 20, marginBottom: 34 },
  name: { fontFamily: font.heavy, fontSize: 64, lineHeight: 76, color: color.text },
  tagline: { fontFamily: font.regular, fontSize: 19, color: color.muted },
  actions: { padding: 24, gap: 12, width: '100%', maxWidth: 440, alignSelf: 'center' },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
  link: { textDecorationLine: 'underline', paddingVertical: 8 },
});
