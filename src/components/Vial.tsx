import { memo, useEffect, useId, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { VialSize } from '../game/layout';
import type { Cell, Vial as VialData } from '../game/types';
import { webLayer } from '../lib/webLayer';
import { color, font, HIDDEN, LIQUIDS } from '../theme';
import { Sparkles } from './Sparkles';
import { ColorSymbol } from './Symbol';
import { LabelMark, LockMark } from './VialMarks';

export const MOVE_MS = 240;
export const RETURN_MS = 220;
export const pourMs = (count: number) => 160 + Math.min(count, 6) * 80;

export interface PourJob {
  id: number;
  role: 'source' | 'target';
  color: number;
  count: number;
  /** Zawartość źródła sprzed przelania; nowy wierzch odkrywa się dopiero po powrocie. */
  before?: VialData;
  /** Przesunięcie, po którym róg wylotu znajdzie się nad fiolką docelową. */
  dx: number;
  dy: number;
  /** 1 = przechył w prawo, -1 = w lewo. */
  side: 1 | -1;
}

interface Props {
  cells: VialData;
  capacity: number;
  size: VialSize;
  x: number;
  y: number;
  selected: boolean;
  complete: boolean;
  symbols: boolean;
  /** Numer koloru etykiety i zamkniętej kłódki. */
  label: number | null;
  lock: number | null;
  shakeKey: number;
  job: PourJob | null;
}

const WALL = 2.5;

/** Kąt, przy którym ciecz o poziomie h sięga krawędzi wylotu (pole przekroju się zachowuje). */
function pourAngle(h: number, W: number, H: number): number {
  'worklet';
  if (h <= 0.5) return Math.PI / 2 - 0.02;
  return h >= H / 2 ? Math.atan((H - h) / (W / 2)) : Math.atan((H * H) / (2 * h * W));
}

/** Wysokość powierzchni na osi fiolki po przechyleniu, dla cieczy o poziomie h w pionie. */
function axisHeight(h: number, tan: number, W: number): number {
  'worklet';
  const a = (W / 2) * tan;
  if (h >= a) return h;
  return tan * (Math.sqrt((2 * h * W) / tan) - W / 2);
}

interface Segment {
  color: number;
  hidden: boolean;
  top: number;
}

function toSegments(cells: readonly Cell[]): Segment[] {
  const out: Segment[] = [];
  cells.forEach((c, i) => {
    const last = out[out.length - 1];
    if (last && last.hidden === c.hidden && (c.hidden || last.color === c.color)) last.top = i + 1;
    else out.push({ color: c.color, hidden: c.hidden, top: i + 1 });
  });
  return out;
}

const Liquid = memo(function Liquid({ seg, W, H, unit, fill, tilt }: {
  seg: Segment; W: number; H: number; unit: number;
  fill: SharedValue<number>; tilt: SharedValue<number>;
}) {
  const L = 2 * (H + W);
  const top = seg.top;
  const style = useAnimatedStyle(() => {
    const level = Math.min(top, fill.value) * unit;
    const angle = tilt.value;
    const tan = Math.tan(Math.abs(angle));
    return {
      transform: [
        { translateY: H - axisHeight(level, tan, W) },
        { rotate: `${-angle}rad` },
      ],
    };
  });
  const [base, light] = seg.hidden ? HIDDEN : LIQUIDS[seg.color];
  return (
    <Animated.View
      style={[
        { position: 'absolute', top: 0, left: (W - L) / 2, width: L, height: L, backgroundColor: base,
          transformOrigin: '50% 0%' },
        style,
      ]}
    >
      <View style={{ height: Math.max(2.5, unit * 0.11), backgroundColor: light }} />
    </Animated.View>
  );
});

const Mark = memo(function Mark({ index, cell, unit, W, fill }: {
  index: number; cell: Cell; unit: number; W: number; fill: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({ opacity: fill.value >= index + 0.9 ? 1 : 0 }));
  const s = Math.min(unit * 0.6, W * 0.5);
  return (
    <Animated.View style={[styles.mark, { bottom: index * unit, height: unit }, style]}>
      {cell.hidden
        ? <Text allowFontScaling={false} style={{ color: '#A99FE0', fontFamily: font.heavy, fontSize: s, lineHeight: s * 1.35 }}>?</Text>
        : <ColorSymbol index={cell.color} size={s} />}
    </Animated.View>
  );
});

const Glass = memo(function Glass({ w, h, capped, tint }: { w: number; h: number; capped: boolean; tint: string }) {
  // W przeglądarce identyfikatory są wspólne dla całej strony, także dla ukrytych ekranów.
  const id = useId().replace(/\W/g, '');
  const r = w / 2 - 1;
  const lip = 5;
  const body = `M1.500 ${lip} V${h - r - 1} A${r - 0.5} ${r} 0 0 0 ${w - 1.5} ${h - r - 1} V${lip}`;
  return (
    <Svg width={w} height={h + 14} viewBox={`0 -14 ${w} ${h + 14}`} style={{ position: 'absolute', top: -14 }}>
      <Defs>
        <LinearGradient id={`shade${id}`} x1="0" x2="1" y1="0" y2="0">
          <Stop offset="0" stopColor="#000" stopOpacity="0.28" />
          <Stop offset="0.25" stopColor="#fff" stopOpacity="0.1" />
          <Stop offset="0.6" stopColor="#fff" stopOpacity="0" />
          <Stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </LinearGradient>
        <LinearGradient id={`shine${id}`} x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor="#fff" stopOpacity="0.75" />
          <Stop offset="1" stopColor="#fff" stopOpacity="0.12" />
        </LinearGradient>
      </Defs>
      <Path d={`${body} Z`} fill={`url(#shade${id})`} />
      <Path d={body} fill="none" stroke={color.glass} strokeOpacity={0.75} strokeWidth={WALL} />
      <Rect x={w * 0.17} y={lip + 9} width={Math.max(3, w * 0.11)} height={h * 0.62} rx={w * 0.06} fill={`url(#shine${id})`} />
      <Rect x={w * 0.8} y={h * 0.45} width={2} height={h * 0.3} rx={1} fill="#fff" opacity={0.28} />
      {capped && (
        <>
          <Path d={`M${w * 0.2} -9 Q${w / 2} -14 ${w * 0.8} -9 L${w * 0.76} 9 H${w * 0.24} Z`} fill="#C98B52" />
          <Path d={`M${w * 0.2} -9 Q${w / 2} -14 ${w * 0.8} -9 L${w * 0.79} -4 Q${w / 2} -9 ${w * 0.21} -4 Z`} fill="#E9B67F" />
        </>
      )}
      <Rect x={0.5} y={0.5} width={w - 1} height={6} rx={3} fill={capped ? tint : '#8E9BDB'} fillOpacity={0.55}
        stroke={color.glass} strokeOpacity={0.95} strokeWidth={1.4} />
    </Svg>
  );
});

export const Vial = memo(function Vial({ cells, capacity, size, x, y, selected, complete, symbols, label, lock, shakeKey, job }: Props) {
  const { w, h, unit } = size;
  const W = w - WALL * 2;
  const H = h - WALL;
  const lift = useSharedValue(0);
  const shake = useSharedValue(0);
  const carry = useSharedValue(0);
  const fill = useSharedValue(cells.length);
  const flow = useSharedValue(0);
  const pop = useSharedValue(1);
  const isSource = job?.role === 'source';
  const side = job?.side ?? 1;

  // W trakcie przelewania źródło nadal pokazuje warstwy, które właśnie z niego wypływają.
  const shown = useMemo<readonly Cell[]>(
    () => job?.before ?? cells,
    [cells, job],
  );
  const segments = useMemo(() => toSegments(shown), [shown]);

  useEffect(() => {
    lift.value = withSpring(selected ? -Math.min(18, unit * 0.6) : 0, { damping: 13, stiffness: 260, mass: 0.6 });
  }, [selected, unit, lift]);

  useEffect(() => {
    if (!shakeKey) return;
    shake.value = withSequence(
      ...[-6, 6, -4, 4, 0].map((v) => withTiming(v, { duration: 45 })) as [number, ...number[]],
    );
  }, [shakeKey, shake]);

  useEffect(() => {
    if (!job) {
      // Porządkujemy też po przerwanej animacji, np. po zmianie rozmiaru okna.
      carry.value = 0;
      flow.value = 0;
      fill.value = cells.length;
      return;
    }
    const ms = pourMs(job.count);
    const pouring = { duration: ms, easing: Easing.inOut(Easing.quad) };
    if (job.role === 'source') {
      fill.value = cells.length + job.count;
      carry.value = withSequence(
        withTiming(1, { duration: MOVE_MS, easing: Easing.out(Easing.cubic) }),
        withDelay(ms, withTiming(0, { duration: RETURN_MS, easing: Easing.inOut(Easing.cubic) })),
      );
      fill.value = withDelay(MOVE_MS, withTiming(cells.length, pouring));
    } else {
      fill.value = cells.length - job.count;
      fill.value = withDelay(MOVE_MS, withTiming(cells.length, pouring));
      flow.value = withDelay(MOVE_MS - 30, withSequence(
        withTiming(1, { duration: 60 }),
        withDelay(ms - 60, withTiming(0, { duration: 80 })),
      ));
    }
    // Animację uruchamia tylko nowe przelanie, nie każda zmiana zawartości.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job, job ? 0 : cells]);

  useEffect(() => {
    if (complete) pop.value = withSequence(withTiming(1.09, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 220 }));
  }, [complete, pop]);

  const tilt = useSharedValue(0);
  const wrapper = useAnimatedStyle(() => {
    const angle = carry.value * pourAngle(fill.value * unit, W, H) * side;
    tilt.value = angle;
    return {
      transform: [
        { translateX: (job && isSource ? job.dx : 0) * carry.value + shake.value },
        { translateY: (job && isSource ? job.dy : 0) * carry.value + lift.value },
        { rotate: `${angle}rad` },
        { scale: pop.value },
      ],
    };
  });
  const stream = useAnimatedStyle(() => ({
    opacity: flow.value > 0.02 ? 1 : 0,
    transform: [{ scaleX: 0.4 + flow.value * 0.6 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', left: x, top: y, width: w, height: h, zIndex: isSource ? 20 : 1,
          transformOrigin: isSource ? (side === 1 ? '100% 0%' : '0% 0%') : '50% 50%' },
        webLayer,
        wrapper,
      ]}
    >
      <View style={[styles.back, { borderBottomLeftRadius: w / 2, borderBottomRightRadius: w / 2 }]} />
      {job?.role === 'target' && (
        // Strumień sięga dna, a ciecz zasłania jego dolną część, więc wysokość jest stała.
        <Animated.View style={[styles.stream, { left: w / 2 - 3, height: H + 10, backgroundColor: LIQUIDS[job.color][0] }, stream]} />
      )}
      <View style={[styles.inner, { left: WALL, width: W, height: H, borderBottomLeftRadius: W / 2, borderBottomRightRadius: W / 2 }]}>
        {/* Górne warstwy rysujemy najpierw, niższe przykrywają je od swojej powierzchni w dół. */}
        {[...segments].reverse().map((seg) => (
          <Liquid key={`${seg.top}-${seg.color}-${seg.hidden}`} seg={seg} W={W} H={H} unit={unit} fill={fill} tilt={tilt} />
        ))}
        {shown.map((cell, i) => (cell.hidden || symbols) && (
          <Mark key={i} index={i} cell={cell} unit={unit} W={W} fill={fill} />
        ))}
      </View>
      <Glass w={w} h={h} capped={complete} tint={cells[0] ? LIQUIDS[cells[0].color][1] : '#fff'} />
      {label !== null && <LabelMark index={label} w={w} h={h} />}
      {lock !== null && <LockMark index={lock} w={w} h={h} />}
      {complete && <Sparkles width={w} height={h} tint={LIQUIDS[cells[0].color][1]} />}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  back: { ...StyleSheet.absoluteFill, top: 4, backgroundColor: 'rgba(190,200,255,0.09)' },
  inner: { position: 'absolute', top: 0, overflow: 'hidden' },
  stream: { position: 'absolute', top: -13, width: 6, borderRadius: 3 },
  mark: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
});
