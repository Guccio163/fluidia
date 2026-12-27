import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { LIQUIDS } from '../theme';

const DURATION = 3.4;

interface Piece {
  x: number; y: number; vx: number; vy: number; spin: number; phase: number; w: number; h: number; tint: string;
}

function Bit({ t, p }: { t: SharedValue<number>; p: Piece }) {
  const style = useAnimatedStyle(() => {
    const s = t.value;
    // Opór powietrza hamuje wystrzał, potem confetti spokojnie opada.
    const drag = (1 - Math.exp(-2.6 * s)) / 2.6;
    return {
      opacity: s > DURATION - 0.7 ? Math.max(0, (DURATION - s) / 0.7) : 1,
      transform: [
        { translateX: p.x + p.vx * drag + Math.sin(s * 4 + p.phase) * 14 },
        { translateY: p.y + p.vy * drag + 95 * s * s * 0.9 },
        { rotate: `${p.spin * s}rad` },
        { scaleY: Math.cos(s * 7 + p.phase) },
      ],
    };
  });
  return (
    <Animated.View
      style={[{ position: 'absolute', width: p.w, height: p.h, borderRadius: p.w === p.h ? p.w / 2 : 2, backgroundColor: p.tint }, style]}
    />
  );
}

export function Confetti() {
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  const pieces = useMemo<Piece[]>(
    () => Array.from({ length: 84 }, (_, i) => {
      const left = i % 2 === 0;
      const angle = (left ? -1 : 1) * (0.15 + Math.random() * 0.75);
      const speed = height * (1.3 + Math.random() * 1.3);
      const round = i % 5 === 0;
      const w = 7 + Math.random() * 5;
      return {
        x: left ? width * 0.05 : width * 0.95,
        y: height * 0.72,
        vx: -Math.sin(angle) * speed * 0.55 * Math.min(1.4, width / 600 + 0.5),
        vy: -Math.cos(angle) * speed,
        spin: (Math.random() - 0.5) * 9,
        phase: Math.random() * 6,
        w,
        h: round ? w : w * 1.7,
        tint: LIQUIDS[i % 10][i % 3 ? 0 : 1],
      };
    }),
    // Rozrzut losujemy raz na wygraną.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  useEffect(() => {
    t.value = withTiming(DURATION, { duration: DURATION * 1000, easing: Easing.linear });
  }, [t]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {pieces.map((p, i) => <Bit key={i} t={t} p={p} />)}
    </View>
  );
}
