import { memo, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { isComplete, isLocked } from '../game/engine';
import { layoutBoard } from '../game/layout';
import type { Board as BoardData } from '../game/types';
import { useStrings } from '../lib/i18n';
import type { ActivePour } from '../state/useGame';
import { Vial, type PourJob } from './Vial';

interface Props {
  board: BoardData;
  selected: number | null;
  pours: ActivePour[];
  shake: { index: number; key: number };
  symbols: boolean;
  onTap: (index: number) => void;
}

/** Osobny, zapamiętany element: przy każdym ruchu odświeżają się tylko dotknięte fiolki. */
const Hit = memo(function Hit({ index, count, label, lock, selected, x, y, w, h, onTap }: {
  index: number; count: number; label: number | null; lock: number | null; selected: boolean; x: number; y: number; w: number; h: number; onTap: (index: number) => void;
}) {
  const t = useStrings();
  const marks = [
    label === null ? '' : `, ${t.labelSpoken}: ${t.colors[label]}`,
    lock === null ? '' : `, ${t.lockSpoken}: ${t.colors[lock]}`,
  ].join('');
  return (
    <Pressable onPress={() => onTap(index)} accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${t.vial} ${index + 1}, ${count ? `${count} ${t.layers}` : t.empty}${marks}`}
      testID={`vial-${index}`}
      style={[styles.hit, { left: x - 6, top: y - 16, width: w + 12, height: h + 26 }]} />
  );
});

export function Board({ board, selected, pours, shake, symbols, onTap }: Props) {
  const [area, setArea] = useState({ width: 0, height: 0 });
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  // onLayout w przeglądarce czeka na klatkę, więc pierwszy rozmiar mierzymy od razu.
  useLayoutEffect(() => {
    areaRef.current?.measure((_x, _y, width, height) => {
      if (width && height) setArea({ width, height });
    });
  }, []);
  const count = board.vials.length;
  const layout = useMemo(
    () => (area.width ? layoutBoard(count, board.capacity, area.width, area.height) : null),
    [area, count, board.capacity],
  );

  // Obiekty przelewania muszą być stałe między renderami, bo ich zmiana uruchamia animację.
  const jobKey = pours.map((p) => p.id).join();
  const jobs = useMemo(() => {
    const out = new Map<number, PourJob>();
    if (!layout) return out;
    for (const p of pours) {
      const from = layout.positions[p.from];
      const to = layout.positions[p.to];
      const mouthX = to.x + layout.w / 2;
      // Przechylona fiolka leży prawie poziomo, więc kładziemy ją na szerszą stronę ekranu.
      const side: 1 | -1 = mouthX >= area.width / 2 ? 1 : -1;
      const base = { id: p.id, color: p.color, count: p.count, side };
      out.set(p.from, { ...base, role: 'source', before: p.before, dx: mouthX - (from.x + (side === 1 ? layout.w : 0)), dy: to.y - 14 - from.y });
      out.set(p.to, { ...base, role: 'target', dx: 0, dy: 0 });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobKey, layout]);

  /** Kłódka znika dopiero, gdy ciecz dopełni fiolkę z jej kolorem. */
  const lockAt = (i: number) => {
    const key = board.locks[i] ?? null;
    return key !== null && (isLocked(board, i) || pours.some((p) => p.color === key && !p.landed)) ? key : null;
  };

  return (
    <View ref={areaRef} style={styles.area} onLayout={(e) => setArea(e.nativeEvent.layout)}>
      {layout && board.vials.map((cells, i) => {
        const { x, y } = layout.positions[i];
        const incoming = pours.find((p) => p.to === i);
        return (
          <Vial key={i} cells={cells} capacity={board.capacity} size={layout} x={x} y={y}
            selected={selected === i}
            complete={isComplete(cells, board.capacity) && (!incoming || incoming.landed)}
            symbols={symbols}
            label={board.labels[i] ?? null}
            lock={lockAt(i)}
            shakeKey={shake.index === i ? shake.key : 0}
            job={jobs.get(i) ?? null} />
        );
      })}
      {layout && board.vials.map((cells, i) => {
        const { x, y } = layout.positions[i];
        return (
          <Hit key={i} index={i} count={cells.length} label={board.labels[i] ?? null} lock={isLocked(board, i) ? board.locks[i] : null} selected={selected === i}
            x={x} y={y} w={layout.w} h={layout.h} onTap={onTap} />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { flex: 1, marginHorizontal: 8 },
  hit: { position: 'absolute', zIndex: 30 },
});
