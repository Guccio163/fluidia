import { router } from 'expo-router';
import { memo, useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { mechanicsOf } from '../game/mechanics';
import type { Layout } from '../game/types';
import { useStrings } from '../lib/i18n';
import { learnMechanics, unknownMechanics, useStore } from '../state/store';
import { useGame, type GameRules } from '../state/useGame';
import { color, font } from '../theme';
import { Board } from './Board';
import { Confetti } from './Confetti';
import { MechanicIntro } from './MechanicIntro';
import { Button, Header, Icon, RoundButton, Screen, type IconName } from './ui';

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

interface Props {
  level: Layout;
  rules: GameRules;
  /** Nazwa poziomu i jego wyróżnienie w nagłówku. */
  title: ReactNode;
  /** Wskazówka albo zegar nad planszą. */
  status?: (moves: number) => ReactNode;
  /** Zawartość okna po wygranej. */
  finished: ReactNode;
  /** Plansza jest niewidoczna, a zegar wyzwania stoi. */
  covered?: boolean;
  onIntroChange?: (open: boolean) => void;
}

/** Ekran gry wspólny dla poziomów i codziennych wyzwań. */
export function Game({ level, rules, title, status, finished, covered = false, onIntroChange }: Props) {
  const t = useStrings();
  const symbols = useStore((s) => s.settings.symbols);
  const g = useGame(level, rules);
  // Objaśnienie zależy od tego, co gracz już poznał, a nie od numeru poziomu.
  const [intro, setIntro] = useState(() => unknownMechanics(level));
  const [firstIntro, setFirstIntro] = useState(intro.length > 0);
  useEffect(() => onIntroChange?.(firstIntro), [firstIntro, onIntroChange]);
  const hidden = covered || (!!onIntroChange && firstIntro);
  const mechanics = mechanicsOf(level);
  const exit = () => (router.canGoBack() ? router.back() : router.replace('/home'));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header
          left={<RoundButton icon="back" label={t.back} onPress={exit} />}
          title={
            <>{title}</>
          }
          right={(
            <View accessible accessibilityLabel={`${t.movesLeft}: ${g.movesLeft}`} style={styles.moves}>
              <Text style={[styles.movesValue, g.movesLeft <= 3 && { color: color.expert }]}>{g.movesLeft}</Text>
              <Text style={styles.movesLabel}>{t.moves}</Text>
            </View>
          )}
        />
        <View style={{ zIndex: 40 }}>
          {mechanics.length > 0
            ? (
              <Text accessibilityRole="button" suppressHighlighting onPress={() => setIntro(mechanics)} style={[styles.tip, styles.help]}>
                {t.howItWorks}
              </Text>
            )
            : !status && <Text style={styles.tip} />}
          {status?.(g.moves)}
          {g.stuck && (
            <Animated.View entering={FadeIn} accessibilityLiveRegion="polite" style={styles.stuck}>
              <Text style={styles.stuckTitle}>{t.stuck}</Text>
              <Text style={styles.stuckText}>{rules.extras ? t.stuckText : rules.undos ? t.stuckNoVial : t.stuckNoHelp}</Text>
            </Animated.View>
          )}
        </View>
        <View style={[styles.board, hidden && styles.gone]} aria-hidden={hidden} importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}>
          <Board board={g.board} selected={g.selected} pours={g.pours} shake={g.shake} symbols={symbols} onTap={g.tap} />
        </View>
        <View style={styles.bottom}>
          <View style={styles.tools}>
            {rules.undos > 0 && <Tool icon="undo" label={t.undo} count={g.undos} disabled={!g.moves || !g.undos || g.won} onPress={g.undo} />}
            {rules.extras > 0 && <Tool icon="vial" label={t.vial} spoken={t.addVial} count={g.extras} disabled={!g.extras || g.won} onPress={g.addVial} />}
            <Tool icon="restart" label={t.restart} disabled={!g.moves || g.won} onPress={g.restart} />
          </View>
        </View>
      </Screen>
      {intro.length > 0 && <MechanicIntro mechanics={intro} onDone={() => { learnMechanics(intro); setIntro([]); setFirstIntro(false); }} />}
      {g.finished && (
        <View style={styles.overlay} accessibilityViewIsModal>
          <Animated.View entering={ZoomIn.duration(280)} style={styles.panel}>
            <Text accessibilityRole="header" style={styles.won}>{t.won}</Text>
            {finished}
          </Animated.View>
          <Confetti />
        </View>
      )}
      {g.lost && (
        <View style={styles.overlay} accessibilityViewIsModal>
          <Animated.View entering={ZoomIn.duration(280)} style={styles.panel}>
            <Text accessibilityRole="header" style={styles.lost}>{t.lost}</Text>
            <Text style={styles.stuckText}>{t.lostText}</Text>
            <Button label={t.tryAgain} style={styles.wide} onPress={g.restart} />
            {g.undos > 0 && <Button kind="secondary" label={`${t.undoMove} (${g.undos})`} style={styles.wide} onPress={g.undo} />}
            <Button kind="secondary" label={t.menu} style={styles.wide} onPress={exit} />
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  moves: { width: 52, alignItems: 'center' },
  movesValue: { fontFamily: font.heavy, fontSize: 23, lineHeight: 27, color: color.text, fontVariant: ['tabular-nums'] },
  movesLabel: { fontFamily: font.regular, fontSize: 13, lineHeight: 17, color: color.muted },
  tip: { fontFamily: font.regular, fontSize: 17, lineHeight: 23, minHeight: 23, color: color.muted, textAlign: 'center', paddingHorizontal: 28 },
  help: { alignSelf: 'center', textDecorationLine: 'underline' },
  board: { flex: 1 },
  gone: { opacity: 0, pointerEvents: 'none' },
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
  lost: { fontFamily: font.heavy, fontSize: 30, lineHeight: 40, color: color.text, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
});
