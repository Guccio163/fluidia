import { describe, expect, it } from 'vitest';
import { applyMove, createBoard, getMove, hasUsefulMove, isWon, starsFor } from '../src/game/engine';

const board = (vials: string[], capacity = 4, hidden?: string[]) => createBoard({ vials, capacity, hidden });
const text = (b: ReturnType<typeof board>) =>
  b.vials.map((v) => v.map((c) => String.fromCharCode(65 + c.color)).join(''));

describe('przelewanie', () => {
  it('przelewa całą wierzchnią warstwę na ten sam kolor', () => {
    const b = board(['ABB', 'CB']);
    expect(text(applyMove(b, getMove(b, 0, 1)!))).toEqual(['A', 'CBBB']);
  });
  it('przelewa tylko część, gdy brakuje miejsca', () => {
    const b = board(['ABBB', 'CCB']);
    const m = getMove(b, 0, 1)!;
    expect(m.count).toBe(1);
    expect(text(applyMove(b, m))).toEqual(['ABB', 'CCBB']);
  });
  it('przelewa do pustej fiolki', () => {
    const b = board(['AB', '']);
    expect(text(applyMove(b, getMove(b, 0, 1)!))).toEqual(['A', 'B']);
  });
  it('odrzuca inny kolor, pełną, tę samą i pustą fiolkę', () => {
    const b = board(['AB', 'BA', 'CCAB', '']);
    expect(getMove(b, 0, 1)).toBeNull();
    expect(getMove(b, 0, 2)).toBeNull();
    expect(getMove(b, 0, 0)).toBeNull();
    expect(getMove(b, 3, 0)).toBeNull();
  });
  it('blokuje ukończoną fiolkę', () => {
    expect(getMove(board(['AAAA', '']), 0, 1)).toBeNull();
  });
  it('działa dla fiolki na 10 warstw', () => {
    const b = board(['BAAAAAA', 'AAAAAA'], 10);
    expect(getMove(b, 0, 1)!.count).toBe(4);
  });
});

describe('ukryte warstwy', () => {
  it('nie przelewa zakrytych i odkrywa nowy wierzch', () => {
    const b = board(['ABB', ''], 4, ['110', '']);
    const m = getMove(b, 0, 1)!;
    expect(m.count).toBe(1);
    const after = applyMove(b, m);
    expect(after.vials[0].map((c) => c.hidden)).toEqual([true, false]);
    // Cofnięcie wraca do poprzedniej planszy, w której warstwa jest zakryta.
    expect(b.vials[0].map((c) => c.hidden)).toEqual([true, true, false]);
  });
  it('ukończenie fiolki odkrywa jej zakryty spód', () => {
    const b = board(['BA', 'AAA'], 4, ['', '110']);
    const after = applyMove(b, getMove(b, 0, 1)!);
    expect(after.vials[1].every((c) => !c.hidden)).toBe(true);
    expect(getMove(after, 1, 0)).toBeNull();
  });
  it('wierzch jest zawsze widoczny', () => {
    expect(board(['AB'], 4, ['11']).vials[0].map((c) => c.hidden)).toEqual([true, false]);
  });
});

describe('koniec poziomu', () => {
  it('wygrana wymaga pełnych fiolek', () => {
    expect(isWon(board(['AAAA', '', 'BBBB']))).toBe(true);
    expect(isWon(board(['AAA', 'A']))).toBe(false);
  });
  it('wykrywa brak sensownych ruchów', () => {
    expect(hasUsefulMove(board(['ABAB', 'BABA']))).toBe(false);
    expect(hasUsefulMove(board(['ABAB', 'BABA', '']))).toBe(true);
    expect(hasUsefulMove(board(['AA', '', 'BABA'])) ).toBe(true);
    expect(hasUsefulMove(board(['CC', '']))).toBe(false);
  });
  it('liczy gwiazdki', () => {
    expect([starsFor(20, 20), starsFor(23, 20), starsFor(24, 20), starsFor(30, 20), starsFor(31, 20)]).toEqual([3, 3, 2, 2, 1]);
  });
});
