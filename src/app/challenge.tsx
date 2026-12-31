import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { Game } from '../components/Game';
import { Streak } from '../components/RankRow';
import { Button } from '../components/ui';
import { undoLimit } from '../game/config';
import { dayOf, formatTime } from '../game/daily';
import { useLanguage, useStrings } from '../lib/i18n';
import { challengeOn, usePlayClock } from '../state/daily';
import { completeDaily, dailyOf, getState, useDaily, useStore } from '../state/store';
import type { Snapshot } from '../state/useGame';
import { color, font } from '../theme';

/** Plansza przerwanego wyzwania. Po zamknięciu gry zostaje sam czas, a plansza zaczyna się od nowa. */
let kept: { key: string; game: Snapshot } | null = null;

/** Osobno, żeby co sekundę odświeżał się tylko zegar, a nie plansza. */
function Clock({ elapsed }: { elapsed: () => number }) {
  const [text, setText] = useState(() => formatTime(elapsed()));
  useEffect(() => {
    const timer = setInterval(() => setText(formatTime(elapsed())), 250);
    return () => clearInterval(timer);
  }, [elapsed]);
  return <Text accessibilityRole="timer" style={styles.clock}>{text}</Text>;
}

export default function Challenge() {
  const t = useStrings();
  const language = useLanguage();
  const active = useStore((s) => s.active);
  // Kto zaczął przed północą, kończy wyzwanie z dnia, w którym zaczął.
  const [day] = useState(() => dayOf(new Date()));
  const [open] = useState(() => !!active && dailyOf(active)?.day !== day);
  const [away, setAway] = useState(false);
  const [intro, setIntro] = useState(true);
  const [won, setWon] = useState(false);
  const elapsed = usePlayClock(day, open && !intro && !away && !won);
  const result = useDaily();
  const challenge = challengeOn(day);
  useEffect(() => {
    const app = AppState.addEventListener('change', (next) => {
      if (next !== 'active') setAway(true);
    });
    return () => app.remove();
  }, []);

  if (!active) return <Redirect href="/" />;
  if (!challenge || !open) return <Redirect href="/daily" />;
  const key = `${active}:${challenge.id}`;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/daily'));
  return (
    <View style={{ flex: 1 }}>
      <Game level={challenge} covered={away && !won} onIntroChange={setIntro}
        rules={{
          limit: challenge.limit,
          undos: challenge.mode === 'noUndo' ? 0 : undoLimit(challenge.capacity),
          extras: 0,
          onWin: () => {
            completeDaily(day, elapsed());
            setWon(true);
          },
          resume: kept?.key === key ? kept.game : null,
          onLeave: (game) => { kept = dailyOf(getState().active ?? '')?.day === day ? null : { key, game }; },
        }}
        title={(
          <>
            <Text accessibilityRole="header" style={styles.title}>{t.daily}</Text>
            <View style={styles.tag}><Text style={styles.tagText}>{t.modes[challenge.mode].title}</Text></View>
          </>
        )}
        status={() => (
          <View style={styles.status}>
            <Text style={styles.hint}>{t.modes[challenge.mode].text}</Text>
            <Clock elapsed={elapsed} />
          </View>
        )}
        finished={(
          <>
            <Text style={styles.label}>{t.yourTime}</Text>
            <Text style={styles.time}>{formatTime(result?.ms ?? 0, true, language === 'pl' ? ',' : '.')}</Text>
            {!!result && (
              <View style={styles.streak}><Text style={styles.label}>{t.streak}</Text><Streak value={result.streak} size={22} /></View>
            )}
            <Button label={t.seeRanking} style={styles.wide} onPress={exit} />
          </>
        )} />
      {away && !won && (
        <View style={styles.pause} accessibilityViewIsModal>
          <Text accessibilityRole="header" style={styles.pauseTitle}>{t.paused}</Text>
          <Text style={styles.hint}>{t.pausedText}</Text>
          <Button label={t.resume} style={styles.wide} onPress={() => setAway(false)} />
          <Button kind="secondary" label={t.menu} style={styles.wide} onPress={exit} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: font.heavy, fontSize: 22, lineHeight: 29, color: color.text },
  tag: { borderRadius: 9, paddingHorizontal: 10, marginTop: 1, backgroundColor: color.accent },
  tagText: { fontFamily: font.bold, fontSize: 14, lineHeight: 21, color: '#26060F' },
  status: { alignItems: 'center', paddingHorizontal: 24 },
  hint: { fontFamily: font.regular, fontSize: 16, lineHeight: 21, color: color.muted, textAlign: 'center' },
  clock: { fontFamily: font.heavy, fontSize: 22, lineHeight: 29, color: color.accent, fontVariant: ['tabular-nums'] },
  label: { fontFamily: font.bold, fontSize: 18, lineHeight: 25, color: color.muted },
  time: { fontFamily: font.heavy, fontSize: 46, lineHeight: 58, color: color.accent, fontVariant: ['tabular-nums'] },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pause: { ...StyleSheet.absoluteFill, backgroundColor: color.bgBottom, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 },
  pauseTitle: { fontFamily: font.heavy, fontSize: 36, lineHeight: 46, color: color.text },
  wide: { alignSelf: 'stretch', maxWidth: 360, width: '100%', marginHorizontal: 'auto' },
});
