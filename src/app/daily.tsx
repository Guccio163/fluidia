import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { RankRow, Streak } from '../components/RankRow';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { dateOf, formatTime, liveStreak, msOfScore, scoreOf } from '../game/daily';
import { rankTimes, type Player } from '../game/ranking';
import { RANKING_SIZE } from '../lib/cloud';
import { useLanguage, useStrings } from '../lib/i18n';
import { getTopTimes } from '../state/account';
import { challengeOn, useToday } from '../state/daily';
import { dailyElapsed, GUEST, useDaily, useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

export default function Daily() {
  const t = useStrings();
  const language = useLanguage();
  const active = useStore((s) => s.active);
  const nick = useStore((s) => (s.active && s.nicks[s.active]) || null);
  const { unlocked } = useProgress();
  const result = useDaily();
  const today = useToday();
  const challenge = challengeOn(today);
  const solved = result?.day === today ? result : null;
  const streak = liveStreak(result, today);
  const spent = useStore(() => dailyElapsed(today));
  const [top, setTop] = useState<{ day: number; players: Player[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const signedIn = !!active && active !== GUEST;
  const load = useCallback(() => {
    if (!signedIn) return;
    setFailed(false);
    getTopTimes(today).then((players) => setTop({ day: today, players }), (e) => {
      console.warn('Ranking dnia się nie wczytał', (e as { code?: string }).code ?? e);
      setFailed(true);
    });
  }, [signedIn, today]);
  useFocusEffect(load);
  const rows = useMemo(() => {
    if (top?.day !== today) return [];
    const me = active && nick && solved ? { uid: active, nick, level: unlocked, score: scoreOf(solved), streak: solved.streak } : null;
    return rankTimes(nick ? top.players : top.players.filter((p) => p.uid !== active), me, RANKING_SIZE);
  }, [top, today, active, nick, solved, unlocked]);

  if (!active) return <Redirect href="/" />;
  const comma = language === 'pl' ? ',' : '.';
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  const date = dateOf(today).toLocaleDateString(language === 'pl' ? 'pl-PL' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  const card = (
    <View style={styles.card}>
      <View style={styles.top}>
        <Text style={styles.date}>{date}</Text>
        <Streak value={streak} size={20} />
      </View>
      {challenge ? (
        <>
          <Text accessibilityRole="header" style={styles.mode}>{t.modes[challenge.mode].title}</Text>
          <Text style={styles.text}>{t.modes[challenge.mode].text}</Text>
          {solved ? (
            <>
              <Text accessibilityLabel={`${t.yourTime}: ${formatTime(solved.ms, true, comma)}`} style={styles.time}>{formatTime(solved.ms, true, comma)}</Text>
              <Text style={styles.text}>{t.dailyDone}</Text>
            </>
          ) : (
            <>
              <Text style={styles.small}>{t.dailyRules}</Text>
              <Button label={spent ? `${t.dailyResume} (${formatTime(spent)})` : t.dailyStart} onPress={() => router.push('/challenge')} />
            </>
          )}
        </>
      ) : <Text style={styles.text}>{t.dailyNone}</Text>}
    </View>
  );
  return (
    <Screen>
      <Header title={t.daily} left={<RoundButton icon="back" label={t.back} onPress={back} />} />
      <FlatList
        data={rows}
        keyExtractor={(r) => r.uid}
        contentContainerStyle={styles.page}
        ListHeaderComponent={(
          <View style={{ gap: 8 }}>
            {card}
            {challenge && <Text accessibilityRole="header" style={styles.heading}>{t.dailyRanking}</Text>}
            {challenge && signedIn && !nick && (
              <Text accessibilityRole="button" onPress={() => router.push('/ranking')} style={styles.link}>{t.nickTitle}</Text>
            )}
          </View>
        )}
        renderItem={({ item }) => <RankRow row={item} value={formatTime(msOfScore(item.score!), true, comma)} />}
        ListEmptyComponent={!challenge ? undefined : !signedIn
          ? <View style={styles.center}><Text style={styles.text}>{t.dailyGuest}</Text><GoogleButton kind="secondary" /></View>
          : failed
            ? <View style={styles.center}><Text style={styles.text}>{t.rankingFailed}</Text><Button kind="secondary" label={t.tryAgain} onPress={load} /></View>
            : top?.day === today ? <Text style={[styles.text, styles.center]}>{t.dailyEmpty}</Text> : <ActivityIndicator style={styles.center} color={color.accent} />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 8, width: '100%', maxWidth: 520, alignSelf: 'center' },
  card: { backgroundColor: color.panel, borderRadius: 24, padding: 20, gap: 10, borderWidth: 2, borderColor: color.panelEdge },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 28 },
  date: { fontFamily: font.bold, fontSize: 17, lineHeight: 24, color: color.accent },
  mode: { fontFamily: font.heavy, fontSize: 32, lineHeight: 42, color: color.text },
  text: { fontFamily: font.regular, fontSize: 17, lineHeight: 24, color: '#CFC7EC' },
  small: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted },
  time: { fontFamily: font.heavy, fontSize: 44, lineHeight: 56, color: color.accent, fontVariant: ['tabular-nums'] },
  heading: { fontFamily: font.heavy, fontSize: 21, lineHeight: 28, color: color.text, marginTop: 14 },
  link: { fontFamily: font.bold, fontSize: 16, lineHeight: 24, color: color.accent, paddingVertical: 8 },
  center: { paddingVertical: 16, gap: 10 },
});
