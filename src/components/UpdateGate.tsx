import { BackHandler, Linking, Modal, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { apkUrl } from '../config';
import { useStrings } from '../lib/i18n';
import { installUpdate, useUpdate } from '../state/update';
import { color, font } from '../theme';
import { Button, Screen } from './ui';

/** Zasłania całą grę, gdy jest nowsza wersja. Nie da się go zamknąć, można tylko zaktualizować albo wyjść. */
export function UpdateGate() {
  const t = useStrings();
  const { release, step, progress } = useUpdate();
  if (!release) return null;
  const label = {
    idle: t.updateNow,
    downloading: `${t.updateLoading} ${Math.floor(progress * 100)}%`,
    ready: t.updateInstall,
    failed: t.updateRetry,
  }[step];
  return (
    <Modal visible animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={() => BackHandler.exitApp()}>
      <SafeAreaProvider>
        <Screen>
          <View style={styles.page}>
            <Text accessibilityRole="header" style={styles.title}>{t.updateTitle}</Text>
            <Text style={styles.text}>{t.updateText}</Text>
            <View style={styles.track}>
              {step === 'downloading' && <View style={[styles.bar, { width: `${progress * 100}%` }]} />}
            </View>
            <Button label={label} onPress={installUpdate} />
            {step === 'failed' && <Text accessibilityLiveRegion="polite" style={[styles.note, { color: color.text }]}>{t.updateFailed}</Text>}
            <Text style={styles.note}>{t.updateNote}</Text>
            {(step === 'failed' || step === 'ready') && (
              <Text accessibilityRole="link" style={[styles.note, styles.link]} onPress={() => Linking.openURL(apkUrl(release.version))}>
                {t.updateBrowser}
              </Text>
            )}
          </View>
        </Screen>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', padding: 24, gap: 14, width: '100%', maxWidth: 440, alignSelf: 'center' },
  title: { fontFamily: font.heavy, fontSize: 34, lineHeight: 42, color: color.text, textAlign: 'center' },
  text: { fontFamily: font.regular, fontSize: 18, lineHeight: 26, color: '#CFC7EC', textAlign: 'center' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', marginVertical: 6 },
  bar: { height: 8, borderRadius: 4, backgroundColor: color.accent },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
  link: { textDecorationLine: 'underline', paddingVertical: 8 },
});
