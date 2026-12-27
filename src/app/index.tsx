import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { Logo } from '../components/Logo';
import { Button, Screen } from '../components/ui';
import { GUEST_ENABLED } from '../config';
import { useStrings } from '../lib/i18n';
import { setActive, GUEST, useStore } from '../state/store';
import { color, font } from '../theme';

export default function Start() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  if (active) return <Redirect href="/home" />;
  return (
    <Screen>
      <View style={styles.hero}>
        <Logo />
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>
      <View style={styles.actions}>
        <GoogleButton />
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
