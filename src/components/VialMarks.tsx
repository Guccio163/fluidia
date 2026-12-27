import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import Svg, { G, Path, Rect } from 'react-native-svg';
import { LIQUIDS, SYMBOLS } from '../theme';

const symbolColor = (index: number) => (index === 10 ? '#3B3F55' : '#FFFFFF');

/** Etykieta u dołu fiolki. Oprócz koloru ma symbol, żeby nie polegać na samym kolorze. */
export const LabelMark = memo(function LabelMark({ index, w, h }: { index: number; w: number; h: number }) {
  const s = Math.min(30, Math.max(20, w * 0.72));
  return (
    <View style={[styles.label, { width: s, height: s, borderRadius: s / 2, left: (w - s) / 2, top: h - s * 0.55, backgroundColor: LIQUIDS[index][0] }]}>
      <Svg width={s * 0.62} height={s * 0.62} viewBox="0 0 24 24">
        <Path d={SYMBOLS[index]} fill={symbolColor(index)} />
      </Svg>
    </View>
  );
});

/** Kłódka w kolorze, który trzeba ukończyć, żeby otworzyć fiolkę. */
export const LockMark = memo(function LockMark({ index, w, h }: { index: number; w: number; h: number }) {
  const s = Math.min(48, w * 1.05);
  return (
    <Animated.View exiting={FadeOut.duration(350)} style={StyleSheet.absoluteFill}>
      <View style={[styles.shade, { borderBottomLeftRadius: w / 2, borderBottomRightRadius: w / 2 }]} />
      <View style={{ position: 'absolute', left: (w - s) / 2, top: (h - s) / 2 }}>
        <Svg width={s} height={s} viewBox="0 0 48 48">
          <Path d="M14 22 V15 a10 10 0 0 1 20 0 V22" fill="none" stroke="#12102B" strokeWidth={9} />
          <Path d="M14 22 V15 a10 10 0 0 1 20 0 V22" fill="none" stroke="#E4E9FF" strokeWidth={5} />
          <Rect x={7} y={20} width={34} height={26} rx={7} fill={LIQUIDS[index][0]} stroke="#FFFFFF" strokeWidth={2.5} />
          <G transform="translate(15.6 24.6) scale(0.7)"><Path d={SYMBOLS[index]} fill={symbolColor(index)} /></G>
        </Svg>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  label: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  shade: { ...StyleSheet.absoluteFill, top: 4, backgroundColor: 'rgba(10,8,30,0.62)' },
});
