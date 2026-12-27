import { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { webLayer } from '../lib/webLayer';

const STAR = 'M12 0C13 8 16 11 24 12C16 13 13 16 12 24C11 16 8 13 0 12C8 11 11 8 12 0z';

function Spark({ t, angle, dist, size, delay, tint }: {
  t: SharedValue<number>; angle: number; dist: number; size: number; delay: number; tint: string;
}) {
  const style = useAnimatedStyle(() => {
    const p = Math.min(1, Math.max(0, (t.value - delay) / (1 - delay)));
    return {
      opacity: p <= 0 || p >= 1 ? 0 : 1 - p * p,
      transform: [
        { translateX: Math.cos(angle) * dist * p },
        { translateY: Math.sin(angle) * dist * p + 26 * p * p },
        { rotate: `${p * 2}rad` },
        { scale: Math.sin(Math.PI * Math.min(1, p + 0.15)) },
      ],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, webLayer, style]}>
      <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={STAR} fill={tint} /></Svg>
    </Animated.View>
  );
}

/** Błyski wokół ukończonej fiolki. Odpalają się raz, przy pojawieniu się komponentu. */
export function Sparkles({ width, height, tint }: { width: number; height: number; tint: string }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withTiming(1, { duration: 950, easing: Easing.out(Easing.quad) });
  }, [t]);
  const sparks = useMemo(
    () => Array.from({ length: 16 }, (_, i) => ({
      angle: (i / 16) * Math.PI * 2 + Math.random() * 0.3,
      dist: width * (0.9 + Math.random() * 0.9),
      size: 9 + Math.random() * 12,
      delay: Math.random() * 0.2,
      x: width / 2 + (Math.random() - 0.5) * width * 0.6,
      y: height * (0.1 + Math.random() * 0.7),
      tint: i % 3 ? tint : '#FFFFFF',
    })),
    [width, height, tint],
  );
  const ring = useAnimatedStyle(() => ({
    opacity: 0.7 * (1 - t.value),
    transform: [{ scale: 1 + t.value * 0.35 }],
  }));
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: width / 2, borderWidth: 3, borderColor: tint }, webLayer, ring]} />
      {sparks.map(({ x, y, ...s }, i) => (
        <View key={i} style={{ position: 'absolute', left: x - s.size / 2, top: y - s.size / 2 }}><Spark t={t} {...s} /></View>
      ))}
    </View>
  );
}
