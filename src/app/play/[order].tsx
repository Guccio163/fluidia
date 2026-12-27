import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Board } from '../../components/Board';
import { Confetti } from '../../components/Confetti';
import { Button, Header, Icon, RoundButton, Screen, Star, type IconName } from '../../components/ui';
import type { LevelDef } from '../../game/types';
import { useStrings, type Strings } from '../../lib/i18n';
import { getLevels, useLevels } from '../../state/levels';
import { useProgress, useStore } from '../../state/store';
import { useGame } from '../../state/useGame';
import { color, font } from '../../theme';

export default function Play() {
  const { order } = useLocalSearchParams<{ order: string }>();
  const active = useStore((s) => s.active);
  if (!active) return <Redirect href="/" />;
  return <Entry key={order} order={Number(order)} />;
}

function Entry({ order }: { order: number }) {
  // Poziom zapamiętujemy na czas gry, żeby pobranie nowych poziomów nie zmieniło go w trakcie.
  const [level] = useState(() => getLevels().find((l) => l.order === order));
  const { unlocked } = useProgress();
  if (!level || level.order > unlocked) return <Redirect href="/levels" />;
  return <Game level={level} />;
}

function tip(level: LevelDef, moves: number, t: Strings) {
  if (level.order === 1) return moves ? t.tutorial2 : t.tutorial;
  if (level.order === getLevels().find((l) => l.hidden)?.order) return t.hiddenTip;
  return '';
}

const Tool = memo(function Tool({ icon, label, spoken = label, count, disabled, onPress }: {
  icon: IconName; label: string; spoken?: string; count?: number; disabled?: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      accessibilityLabel={count === undefined ? spoken : `${spoken}, ${count}`}
      style={({ pressed }) => [styles.tool, disabled && { opacity: 0.4 }, pressed && { transform: [{ scale: 0.95 }] }]}>
      <Icon name={icon} size={27} />
      <Text style={styles.toolText}>{label}</Text>
      {count !== undefined && <View style={styles.badge}><Text style={styles.badgeText}>{count}</Text></View>}
    </Pressable>
  );
});

function Game({ level }: { level: LevelDef }) {
  const t = useStrings();
  const symbols = useStore((s) => s.settings.symbols);
  const g = useGame(level);
  const special = level.difficulty === 'hard' ? t.hard : level.difficulty === 'expert' ? t.expert : null;
  const hasNext = level.order < useLevels().length;
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/levels'));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header
          left={<RoundButton icon="back" label={t.levels} onPress={exit} />}
          title={
            <>
              <Text accessibilityRole="header" style={styles.level}>{t.level} {level.order}</Text>
              {special && (
                <View style={[styles.tag, { backgroundColor: level.difficulty === 'hard' ? color.hard : color.expert }]}>
                  <Text style={styles.tagText}>{special}</Text>
                </View>
              )}
            </>
          }
          right={<View style={styles.moves}><Text style={styles.movesValue}>{g.moves}</Text><Text style={styles.movesLabel}>{t.moves}</Text></View>}
        />
        <View style={{ zIndex: 40 }}>
          <Text style={styles.tip}>{tip(level, g.moves, t)}</Text>
          {g.stuck && (
            <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={styles.stuck}>
              <Text style={styles.stuckTitle}>{t.stuck}</Text>
              <Text style={styles.stuckText}>{t.stuckText}</Text>
            </Animated.View>
          )}
        </View>
        <Board board={g.board} selected={g.selected} pours={g.pours} shake={g.shake} symbols={symbols} onTap={g.tap} />
        <View style={styles.bottom}>
          <View style={styles.tools}>
            <Tool icon="undo" label={t.undo} count={g.undos} disabled={!g.moves || !g.undos || g.won} onPress={g.undo} />
            <Tool icon="vial" label={t.vial} spoken={t.addVial} count={g.extras} disabled={!g.extras || g.won} onPress={g.addVial} />
            <Tool icon="restart" label={t.restart} disabled={!g.moves || g.won} onPress={g.restart} />
          </View>
        </View>
      </Screen>
      {g.finished && (
        <View style={styles.overlay} accessibilityViewIsModal>
          <Animated.View entering={ZoomIn.duration(280)} style={styles.panel}>
            <Text accessibilityRole="header" style={styles.won}>{t.won}</Text>
            <View style={styles.wonStars} accessibilityLabel={`${g.stars}/3`}>
              {[1, 2, 3].map((n) => (
                <Animated.View key={n} entering={ZoomIn.delay(150 + n * 170).springify().damping(9)}
                  style={{ marginTop: n === 2 ? 0 : 14 }}>
                  <Star size={n === 2 ? 82 : 66} on={g.stars >= n} />
                </Animated.View>
              ))}
            </View>
            <Text style={styles.summary}>{t.moves}: {g.moves}</Text>
            {hasNext
              ? <Button label={t.next} style={{ alignSelf: 'stretch' }} onPress={() => router.replace(`/play/${level.order + 1}`)} />
              : <Text style={styles.stuckText}>{t.allDone}</Text>}
            <Button kind="secondary" label={t.again} style={{ alignSelf: 'stretch' }} onPress={g.restart} />
          </Animated.View>
          <Confetti />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  level: { fontFamily: font.heavy, fontSize: 24, lineHeight: 31, color: color.text },
  tag: { borderRadius: 9, paddingHorizontal: 10, marginTop: 1 },
  tagText: { fontFamily: font.bold, fontSize: 14, lineHeight: 21, color: '#26060F' },
  moves: { width: 52, alignItems: 'center' },
  movesValue: { fontFamily: font.heavy, fontSize: 23, lineHeight: 27, color: color.text, fontVariant: ['tabular-nums'] },
  movesLabel: { fontFamily: font.regular, fontSize: 13, lineHeight: 17, color: color.muted },
  tip: { fontFamily: font.regular, fontSize: 17, lineHeight: 23, minHeight: 23, color: color.muted, textAlign: 'center', paddingHorizontal: 28 },
  bottom: { paddingHorizontal: 16, paddingBottom: 14 },
  stuck: { position: 'absolute', top: 0, left: 16, right: 16, backgroundColor: color.panel, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12, borderWidth: 2, borderColor: color.accent },
  stuckTitle: { fontFamily: font.bold, fontSize: 18, color: color.text, textAlign: 'center' },
  stuckText: { fontFamily: font.regular, fontSize: 16, lineHeight: 22, color: color.muted, textAlign: 'center' },
  tools: { flexDirection: 'row', justifyContent: 'center', gap: 12, marginTop: 8 },
  tool: { flex: 1, maxWidth: 130, height: 70, borderRadius: 18, backgroundColor: color.panel, alignItems: 'center', justifyContent: 'center' },
  toolText: { fontFamily: font.bold, fontSize: 15, lineHeight: 20, color: color.text },
  badge: { position: 'absolute', top: -7, right: -4, minWidth: 26, height: 26, borderRadius: 13, paddingHorizontal: 6, backgroundColor: color.accent, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontFamily: font.heavy, fontSize: 15, lineHeight: 21, color: color.accentText },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,6,24,0.74)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  panel: { width: '100%', maxWidth: 360, backgroundColor: color.panel, borderRadius: 28, padding: 24, gap: 12, alignItems: 'center', borderWidth: 2, borderColor: color.panelEdge },
  won: { fontFamily: font.heavy, fontSize: 38, lineHeight: 48, color: color.text },
  wonStars: { flexDirection: 'row', alignItems: 'flex-start' },
  summary: { fontFamily: font.bold, fontSize: 18, color: color.muted },
});
