import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { DifficultyTag } from '../components/DifficultyTag';
import { Game } from '../components/Game';
import { Button } from '../components/ui';
import { EXTRA_VIALS_PER_LEVEL, moveLimit, undoLimit } from '../game/config';
import { useStrings } from '../lib/i18n';
import { useLevels } from '../state/levels';
import { completeLevel, failLevel, openLevel, useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

export default function Play() {
  const t = useStrings();
  const active = useStore((s) => s.active);
  const { unlocked } = useProgress();
  const levels = useLevels();
  // Poziom zapamiętujemy na czas gry. Nie zmieni go zapis wygranej ani pobranie nowych poziomów.
  const [level, setLevel] = useState(() => {
    const next = levels.find((l) => l.order === unlocked);
    return active && next ? openLevel(next) : undefined;
  });
  if (!active) return <Redirect href="/" />;
  if (!level) return <Redirect href="/home" />;
  const following = levels.find((l) => l.order === level.order + 1);
  // Po kilku przegranych ten sam poziom może dostać lżejszy układ.
  const retry = () => {
    const same = levels.find((l) => l.order === level.order);
    if (same) setLevel(openLevel(same));
  };
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/home'));
  return (
    <Game key={level.id} level={level}
      rules={{
        limit: moveLimit(level),
        undos: undoLimit(level.capacity),
        extras: EXTRA_VIALS_PER_LEVEL,
        onWin: (moves) => completeLevel(level, moves),
        onFail: () => failLevel(level.order),
        onRetry: retry,
      }}
      title={(
        <>
          <Text accessibilityRole="header" style={styles.level}>{t.level} {level.order}</Text>
          <DifficultyTag level={level} />
        </>
      )}
      status={level.order === 1 ? (moves) => <Text style={styles.tip}>{moves ? t.tutorial2 : t.tutorial}</Text> : undefined}
      finished={(
        <>
          <Text style={styles.summary}>{t.level} {level.order} {t.completed}</Text>
          {following
            ? <Button label={t.next} style={styles.wide} onPress={() => setLevel(openLevel(following))} />
            : <Text style={styles.done}>{t.allDone}</Text>}
          <Button kind="secondary" label={t.menu} style={styles.wide} onPress={exit} />
        </>
      )} />
  );
}

const styles = StyleSheet.create({
  level: { fontFamily: font.heavy, fontSize: 24, lineHeight: 31, color: color.text },
  tip: { fontFamily: font.regular, fontSize: 17, lineHeight: 23, color: color.muted, textAlign: 'center', paddingHorizontal: 28 },
  summary: { fontFamily: font.bold, fontSize: 18, color: color.muted },
  done: { fontFamily: font.regular, fontSize: 16, lineHeight: 22, color: color.muted, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
});
