import { Redirect, router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Button, Header, Icon, RoundButton, Screen, Star } from '../components/ui';
import type { LevelDef } from '../game/types';
import { useStrings } from '../lib/i18n';
import { useLevels } from '../state/levels';
import { useProgress, useStore } from '../state/store';
import { color, font } from '../theme';

const COLUMNS = 5;
const ROW = 86;

function Tile({ level, current, locked, stars }: { level: LevelDef; current: boolean; locked: boolean; stars: number }) {
  const t = useStrings();
  const special = level.difficulty === 'hard' ? color.hard : level.difficulty === 'expert' ? color.expert : null;
  const name = level.difficulty === 'hard' ? t.hard : level.difficulty === 'expert' ? t.expert : '';
  return (
    <Pressable
      disabled={locked}
      accessibilityRole="button"
      accessibilityLabel={[`${t.level} ${level.order}`, name, locked ? t.locked : ''].filter(Boolean).join(', ')}
      onPress={() => router.push(`/play/${level.order}`)}
      style={({ pressed }) => [
        styles.tile,
        special && { borderColor: special },
        current && styles.current,
        locked && styles.locked,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.number, current && { color: color.accentText }]}>{level.order}</Text>
      {locked
        ? <Icon name="lock" size={16} tint={color.muted} />
        : <View style={styles.stars}>{[1, 2, 3].map((n) => (current ? null : <Star key={n} size={15} on={stars >= n} />))}</View>}
    </Pressable>
  );
}

export default function Levels() {
  const t = useStrings();
  const levels = useLevels();
  const active = useStore((s) => s.active);
  const { unlocked, results } = useProgress();
  const current = Math.min(unlocked, levels.length);
  // Lista nie może zacząć się za nisko, bo ostatnie rzędy nie wypełniłyby ekranu.
  const { height } = useWindowDimensions();
  const visible = Math.ceil((height - 160) / ROW);
  const rows = Math.ceil(levels.length / COLUMNS);
  const firstRow = Math.max(0, Math.min(Math.floor((current - 1) / COLUMNS) - 2, rows - visible));
  const total = levels.reduce((n, l) => n + (results[l.id]?.stars ?? 0), 0);
  if (!active) return <Redirect href="/" />;
  return (
    <Screen>
      <Header
        title={t.levels}
        left={<View style={styles.total}><Star size={20} on /><Text style={styles.totalText}>{total}</Text></View>}
        right={<RoundButton icon="gear" label={t.settings} onPress={() => router.push('/settings')} />}
      />
      <FlatList
        data={levels}
        numColumns={COLUMNS}
        keyExtractor={(l) => l.id}
        initialScrollIndex={firstRow}
        initialNumToRender={visible + 2}
        getItemLayout={(_, index) => ({ length: ROW, offset: ROW * index, index })}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 24 }}
        renderItem={({ item }) => (
          <Tile level={item} current={item.order === unlocked} locked={item.order > unlocked}
            stars={results[item.id]?.stars ?? 0} />
        )}
      />
      <View style={styles.footer}>
        {unlocked > levels.length && <Text style={styles.done}>{t.allDone}</Text>}
        <Button label={`${t.play}: ${t.level.toLowerCase()} ${current}`} onPress={() => router.push(`/play/${current}`)} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1, height: ROW - 10, margin: 5, borderRadius: 18, backgroundColor: color.panel, borderWidth: 2,
    borderColor: color.panelEdge, alignItems: 'center', justifyContent: 'center',
  },
  current: { backgroundColor: color.accent },
  locked: { opacity: 0.5 },
  number: { fontFamily: font.bold, fontSize: 23, lineHeight: 30, color: color.text },
  stars: { flexDirection: 'row' },
  total: { minWidth: 46, height: 46, flexDirection: 'row', alignItems: 'center', gap: 4 },
  totalText: { fontFamily: font.bold, fontSize: 18, color: color.text },
  footer: { paddingHorizontal: 20, paddingVertical: 12, gap: 8 },
  done: { fontFamily: font.regular, fontSize: 15, color: color.muted, textAlign: 'center' },
});
