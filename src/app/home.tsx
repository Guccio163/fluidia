import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { DifficultyTag } from '../components/DifficultyTag';
import { GoogleButton } from '../components/GoogleButton';
import { Logo } from '../components/Logo';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { useStrings } from '../lib/i18n';
import { useLevels } from '../state/levels';
import { GUEST, useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

export default function Home() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  const { unlocked } = useProgress();
  const level = useLevels().find((l) => l.order === unlocked);
  if (!active) return <Redirect href="/" />;
  return (
    <Screen>
      <Header title="" left={<RoundButton icon="trophy" label={t.ranking} onPress={() => router.push('/ranking')} />}
        right={<RoundButton icon="gear" label={t.settings} onPress={() => router.push('/settings')} />} />
      <View style={styles.hero}><Logo /></View>
      <View style={styles.actions}>
        {level ? (
          <>
            <Text style={styles.level}>{t.level} {level.order}</Text>
            <DifficultyTag difficulty={level.difficulty} />
            <Button label={t.play} style={styles.play} onPress={() => router.push('/play')} />
          </>
        ) : <Text style={styles.done}>{t.allDone}</Text>}
        {active === GUEST && (
          <View style={styles.guest}>
            <GoogleButton kind="secondary" />
            <Text style={styles.note}>{t.guestNote}</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  actions: { padding: 24, paddingBottom: 40, width: '100%', maxWidth: 440, minHeight: 200, alignSelf: 'center', alignItems: 'center', justifyContent: 'flex-end' },
  level: { fontFamily: font.heavy, fontSize: 32, lineHeight: 42, color: color.text },
  play: { alignSelf: 'stretch', marginTop: 16 },
  guest: { alignSelf: 'stretch', marginTop: 12, gap: 10 },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
  done: { fontFamily: font.regular, fontSize: 18, lineHeight: 26, color: color.muted, textAlign: 'center' },
});
