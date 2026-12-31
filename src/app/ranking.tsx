import { Redirect, router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { RankRow } from '../components/RankRow';
import { Button, Header, RoundButton, Screen } from '../components/ui';
import { dayOf, scoreOf } from '../game/daily';
import { cleanNick, isNick, rankPlayers, streakOf, type Player } from '../game/ranking';
import { RANKING_SIZE } from '../lib/cloud';
import { useStrings } from '../lib/i18n';
import { changeNick, getTopPlayers } from '../state/account';
import { useLevels } from '../state/levels';
import { GUEST, useDaily, useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

function NickEditor({ nick }: { nick: string | null }) {
  const t = useStrings();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(nick ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const save = async (next: string | null) => {
    if (busy) return;
    if (next !== null && !isNick(next)) return setError(t.nickRules);
    setBusy(true);
    setError('');
    try {
      if (next !== nick) await changeNick(next);
      setText(next ?? '');
      setEditing(false);
    } catch (e) {
      console.warn('Zapis nicku nie powiódł się', (e as { code?: string }).code ?? e);
      setError(t.nickFailed);
    }
    setBusy(false);
  };
  if (nick && !editing)
    return (
      <View style={[styles.card, styles.cardRow]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.note}>{t.yourNick}</Text>
          <Text style={styles.nick}>{nick}</Text>
        </View>
        <Text accessibilityRole="button" onPress={() => { setText(nick); setEditing(true); }} style={styles.link}>{t.change}</Text>
      </View>
    );
  return (
    <View style={styles.card}>
      <Text style={styles.nick}>{nick ? t.yourNick : t.nickTitle}</Text>
      <TextInput value={text} onChangeText={setText} maxLength={16} autoCorrect={false} autoComplete="off" returnKeyType="done"
        accessibilityLabel={t.yourNick} placeholder={t.nickPlaceholder} placeholderTextColor={color.muted}
        onSubmitEditing={() => save(cleanNick(text))} style={styles.input} />
      <Text accessibilityLiveRegion="polite" style={[styles.note, !!error && { color: '#FF8FA8' }]}>{error || t.nickNote}</Text>
      <Button label={busy ? t.saving : t.save} onPress={() => save(cleanNick(text))} />
      {nick && (
        <View style={styles.links}>
          <Text accessibilityRole="button" onPress={() => { setError(''); setEditing(false); }} style={styles.link}>{t.cancel}</Text>
          <Text accessibilityRole="button" onPress={() => save(null)} style={[styles.link, { color: '#FF8FA8' }]}>{t.leaveRanking}</Text>
        </View>
      )}
    </View>
  );
}

export default function Ranking() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  const nick = useStore((s) => (s.active && s.nicks[s.active]) || null);
  const { unlocked } = useProgress();
  const daily = useDaily();
  const last = useLevels().length;
  const today = dayOf(new Date());
  const [top, setTop] = useState<Player[] | null>(null);
  const [failed, setFailed] = useState(false);
  const signedIn = !!active && active !== GUEST;
  const load = useCallback(() => {
    setFailed(false);
    getTopPlayers().then(setTop, (e) => {
      console.warn('Ranking się nie wczytał', (e as { code?: string }).code ?? e);
      setFailed(true);
    });
  }, []);
  useEffect(() => {
    if (signedIn) load();
  }, [signedIn, load]);
  const rows = useMemo(
    () => {
      if (!top) return [];
      if (active && nick) return rankPlayers(top, { uid: active, nick, level: unlocked, ...(daily ? { score: scoreOf(daily), streak: daily.streak } : {}) }, RANKING_SIZE);
      // Bez nicku nie ma nas w rankingu, nawet jeśli pobraliśmy go przed usunięciem.
      return rankPlayers(top.filter((p) => p.uid !== active), null, RANKING_SIZE);
    },
    [top, active, nick, unlocked, daily],
  );
  if (!active) return <Redirect href="/" />;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <Screen>
      <Header title={t.ranking} left={<RoundButton icon="back" label={t.back} onPress={back} />} />
      {signedIn ? (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.uid}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.page}
          ListHeaderComponent={<NickEditor key={active} nick={nick} />}
          renderItem={({ item }) => <RankRow row={item} streak={streakOf(item, today)} value={`${t.level} ${Math.min(item.level, last)}`} />}
          ListEmptyComponent={failed
            ? <View style={styles.center}><Text style={styles.info}>{t.rankingFailed}</Text><Button kind="secondary" label={t.tryAgain} onPress={load} /></View>
            : top ? <Text style={styles.info}>{t.rankingEmpty}</Text> : <ActivityIndicator style={styles.center} color={color.accent} />}
        />
      ) : (
        <View style={styles.page}>
          <Text style={styles.info}>{t.rankingGuest}</Text>
          <GoogleButton />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 32, gap: 8, width: '100%', maxWidth: 520, alignSelf: 'center' },
  card: { backgroundColor: color.panel, borderRadius: 20, padding: 16, gap: 10, marginBottom: 8 },
  cardRow: { flexDirection: 'row', alignItems: 'center' },
  nick: { fontFamily: font.bold, fontSize: 20, lineHeight: 27, color: color.text },
  note: { fontFamily: font.regular, fontSize: 15, lineHeight: 21, color: color.muted },
  input: {
    fontFamily: font.bold, fontSize: 18, color: color.text, backgroundColor: color.bgBottom, borderRadius: 14,
    borderWidth: 2, borderColor: color.panelEdge, paddingHorizontal: 14, height: 54,
  },
  links: { flexDirection: 'row', justifyContent: 'space-between' },
  link: { fontFamily: font.bold, fontSize: 16, color: color.accent, padding: 10 },
  info: { fontFamily: font.regular, fontSize: 17, lineHeight: 24, color: color.muted, textAlign: 'center', paddingVertical: 20 },
  center: { paddingVertical: 24, gap: 4 },
});
