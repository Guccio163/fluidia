import { describe, expect, it } from 'vitest';
import { cleanNick, isNick, rankPlayers } from '../src/game/ranking';

const p = (uid: string, level: number) => ({ uid, nick: uid, level });

describe('ranking', () => {
  it('sprawdza i porządkuje nicki', () => {
    expect(cleanNick('  Żółta   Łódź ')).toBe('Żółta Łódź');
    expect(['Ala', 'Żółw_1', 'a b.c-d', 'a'.repeat(16)].every(isNick)).toBe(true);
    expect(['', 'ab', '-ala', 'ala ', 'a'.repeat(17), 'a<b>c', '😀😀😀'].some(isNick)).toBe(false);
  });
  it('daje to samo miejsce przy remisie', () => {
    expect(rankPlayers([p('a', 9), p('b', 9), p('c', 5)], null, 50).map((r) => r.place)).toEqual([1, 1, 3]);
  });
  it('pokazuje własny, jeszcze niewysłany postęp', () => {
    const rows = rankPlayers([p('a', 9), p('b', 5)], p('b', 12), 50);
    expect(rows.map((r) => [r.uid, r.level, r.place, r.me])).toEqual([['b', 12, 1, true], ['a', 9, 2, false]]);
  });
  it('dopisuje gracza spoza czołówki na końcu, bez miejsca', () => {
    const rows = rankPlayers([p('a', 9), p('b', 5)], p('c', 2), 2);
    expect(rows[2]).toMatchObject({ uid: 'c', place: null, me: true });
  });
});
