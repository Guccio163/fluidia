import { useEffect, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { applyMove, createBoard, getMove } from '../game/engine';
import { DEMOS, type Mechanic } from '../game/mechanics';
import { useStrings } from '../lib/i18n';
import { useStore } from '../state/store';
import type { ActivePour } from '../state/useGame';
import { color, font } from '../theme';
import { Board } from './Board';
import { Button } from './ui';
import { MOVE_MS, pourMs, RETURN_MS } from './Vial';

const PAUSE_MS = 750;
const noop = () => {};

/** Mała plansza, która w kółko pokazuje działanie zasady. */
function Demo({ mechanic }: { mechanic: Mechanic }) {
  // W poziomie ekran jest niski, więc przykład się kurczy, żeby przycisk był widoczny.
  const height = Math.max(110, Math.min(236, useWindowDimensions().height - 280));
  const symbols = useStore((s) => s.settings.symbols);
  const [board, setBoard] = useState(() => createBoard(DEMOS[mechanic].setup));
  const [selected, setSelected] = useState<number | null>(null);
  const [pours, setPours] = useState<ActivePour[]>([]);
  const [shake, setShake] = useState({ index: -1, key: 0 });

  useEffect(() => {
    const { setup, moves } = DEMOS[mechanic];
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const wait = (ms: number) => new Promise<void>((resolve) => { timer = setTimeout(resolve, ms); });
    const run = async () => {
      for (let id = 1; ; ) {
        let now = createBoard(setup);
        setBoard(now);
        for (const [from, to] of moves) {
          await wait(PAUSE_MS);
          if (stopped) return;
          setSelected(from);
          await wait(350);
          if (stopped) return;
          setSelected(null);
          const move = getMove(now, from, to);
          if (!move) {
            setShake((s) => ({ index: to, key: s.key + 1 }));
            continue;
          }
          const pour: ActivePour = { ...move, id: id++, landed: false, before: now.vials[from] };
          now = applyMove(now, move);
          setBoard(now);
          setPours([pour]);
          await wait(MOVE_MS + pourMs(move.count) + 30);
          if (stopped) return;
          setPours([{ ...pour, landed: true }]);
          await wait(RETURN_MS);
          if (stopped) return;
          setPours([]);
        }
        await wait(PAUSE_MS * 2);
        if (stopped) return;
      }
    };
    run();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [mechanic]);

  return (
    <View style={[styles.demo, { height, paddingTop: height * 0.13 }]} pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Board board={board} selected={selected} pours={pours} shake={shake} symbols={symbols} onTap={noop} />
    </View>
  );
}

/** Okno z objaśnieniem zasad. Kilka zasad naraz pokazuje po kolei. */
export function MechanicIntro({ mechanics, onDone }: { mechanics: Mechanic[]; onDone: () => void }) {
  const t = useStrings();
  const [index, setIndex] = useState(0);
  const mechanic = mechanics[index];
  const last = index === mechanics.length - 1;
  return (
    <View style={styles.overlay} accessibilityViewIsModal>
      <Animated.View key={mechanic} entering={ZoomIn.duration(280)} style={styles.panel}>
        <Text style={styles.kicker}>{t.newRule}{mechanics.length > 1 ? ` ${index + 1}/${mechanics.length}` : ''}</Text>
        <Text accessibilityRole="header" style={styles.title}>{t.mechanics[mechanic].title}</Text>
        <Demo mechanic={mechanic} />
        <Text style={styles.text}>{t.mechanics[mechanic].text}</Text>
        <Button label={last ? t.gotIt : t.next} style={styles.wide} onPress={() => (last ? onDone() : setIndex(index + 1))} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(8,6,24,0.8)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  panel: { width: '100%', maxWidth: 360, backgroundColor: color.panel, borderRadius: 28, paddingHorizontal: 24, paddingVertical: 18, gap: 8, alignItems: 'center', borderWidth: 2, borderColor: color.panelEdge },
  kicker: { fontFamily: font.bold, fontSize: 15, lineHeight: 20, color: color.accent },
  title: { fontFamily: font.heavy, fontSize: 28, lineHeight: 36, color: color.text, textAlign: 'center' },
  demo: { alignSelf: 'stretch', borderRadius: 18, backgroundColor: color.bgBottom, overflow: 'hidden' },
  text: { fontFamily: font.regular, fontSize: 17, lineHeight: 24, color: color.muted, textAlign: 'center' },
  wide: { alignSelf: 'stretch', marginTop: 6 },
});
