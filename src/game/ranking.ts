export interface Player {
  uid: string;
  nick: string;
  level: number;
}
export interface RankingRow extends Player {
  /** null = poza pobraną czołówką. */
  place: number | null;
  me: boolean;
}

/** Ten sam wzór pilnuje nicków w firestore.rules. */
const NICK = /^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,14}[\p{L}\p{N}]$/u;

export const cleanNick = (text: string) => text.normalize('NFC').trim().replace(/\s+/g, ' ');
export const isNick = (text: string) => NICK.test(text);

export function isPlayer(p: Player): boolean {
  return typeof p.nick === 'string' && isNick(p.nick) && Number.isInteger(p.level) && p.level >= 1;
}

/** Układa ranking. Własny wiersz pokazuje aktualny postęp, także jeszcze niewysłany. Remis = to samo miejsce. */
export function rankPlayers(top: Player[], me: Player | null, limit: number): RankingRow[] {
  const others = top.filter((p) => p.uid !== me?.uid);
  const inTop = me && (top.length < limit || others.length < top.length || me.level > top[top.length - 1].level);
  const sorted = (inTop ? [...others, me] : others).sort((a, b) => b.level - a.level || a.nick.localeCompare(b.nick));
  const rows: RankingRow[] = sorted.map((p) => ({
    ...p, place: sorted.findIndex((q) => q.level === p.level) + 1, me: p.uid === me?.uid,
  }));
  if (me && !inTop) rows.push({ ...me, place: null, me: true });
  return rows;
}
