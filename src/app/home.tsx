import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DifficultyTag } from '../components/DifficultyTag';
import { GoogleButton } from '../components/GoogleButton';
import { Logo } from '../components/Logo';
import { Streak } from '../components/RankRow';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { liveStreak } from '../game/daily';
import { useStrings } from '../lib/i18n';
import { useLevels } from '../state/levels';
import { challengeOn, useToday } from '../state/daily';
import { GUEST, useDaily, useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

/** Na niskim ekranie logo się zmniejsza, żeby nie zasłaniać przycisków. */
const LOGO_HEIGHT = 310;

export default function Home() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  const { unlocked } = useProgress();
  const level = useLevels().find((l) => l.order === unlocked);
  const today = useToday();
  const daily = useDaily();
  const solved = daily?.day === today;
  const [room, setRoom] = useState(LOGO_HEIGHT);
  if (!active) return <Redirect href="/" />;
  return (
    <Screen>
      <Header title="" left={<RoundButton icon="trophy" label={t.ranking} onPress={() => router.push('/ranking')} />}
        right={<RoundButton icon="gear" label={t.settings} onPress={() => router.push('/settings')} />} />
      <View style={styles.hero} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        <View style={{ transform: [{ scale: Math.min(1, room / LOGO_HEIGHT) }] }}><Logo /></View>
      </View>
      <View style={styles.actions}>
        {level ? (
          <>
            <Text style={styles.level}>{t.level} {level.order}</Text>
            <DifficultyTag level={level} />
            <Button label={t.play} style={styles.play} onPress={() => router.push('/play')} />
          </>
        ) : <Text style={styles.done}>{t.allDone}</Text>}
        {challengeOn(today) && (
          <View style={styles.daily}>
            <Button kind="secondary" label={solved ? `${t.daily} ✓` : t.daily} onPress={() => router.push('/daily')} />
            <View style={styles.streak}><Streak value={liveStreak(daily, today)} size={18} /></View>
          </View>
        )}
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
  daily: { alignSelf: 'stretch', marginTop: 12 },
  streak: { position: 'absolute', right: 18, top: 0, bottom: 4, justifyContent: 'center', pointerEvents: 'none' },
  guest: { alignSelf: 'stretch', marginTop: 12, gap: 10 },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted, textAlign: 'center' },
  done: { fontFamily: font.regular, fontSize: 18, lineHeight: 26, color: color.muted, textAlign: 'center' },
});
