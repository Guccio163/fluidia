export interface VialSize {
  w: number;
  h: number;
  unit: number;
  head: number;
}
export interface Layout extends VialSize {
  positions: { x: number; y: number }[];
}

const GAP_Y = 34;

/** Dobiera liczbę rzędów i wielkość fiolek, żeby cała plansza zmieściła się bez przewijania. */
export function layoutBoard(count: number, capacity: number, width: number, height: number): Layout {
  const slim = Math.min(2.1, 1.2 + (capacity - 4) * 0.13);
  let best: (VialSize & { cols: number; rows: number }) | null = null;
  for (let rows = 1; rows <= Math.min(3, count); rows++) {
    const cols = Math.ceil(count / rows);
    const byHeight = ((height - GAP_Y * rows) / rows) / (capacity + 0.7);
    const byWidth = width / (cols * 1.28) / slim;
    const unit = Math.min(byHeight, byWidth, capacity > 4 ? 34 : 42);
    // Gdy ogranicza nas wysokość, fiolka może być szersza niż wynika z proporcji.
    if (!best || unit > best.unit * 1.02) {
      const w = Math.min(unit * slim, 58);
      best = { cols, rows, unit, w, h: unit * (capacity + 0.6) + 4, head: unit * 0.6 };
    }
  }
  const { cols, rows, w, h, unit, head } = best!;
  const gapX = Math.min(w * 0.55, (width - cols * w) / (cols + 1));
  const gapY = Math.min(GAP_Y * 1.6, (height - rows * h) / (rows + 0.5));
  const top = (height - rows * h - (rows - 1) * gapY) / 2 + 8;
  const positions = Array.from({ length: count }, (_, i) => {
    // Rzędy różnią się najwyżej o jedną fiolkę.
    const base = Math.floor(count / rows);
    const extra = count % rows;
    let row = 0;
    let index = i;
    while (index >= base + (row < extra ? 1 : 0)) index -= base + (row++ < extra ? 1 : 0);
    const inRow = base + (row < extra ? 1 : 0);
    const rowWidth = inRow * w + (inRow - 1) * gapX;
    return { x: (width - rowWidth) / 2 + index * (w + gapX), y: top + row * (h + gapY) };
  });
  return { w, h, unit, head, positions };
}
