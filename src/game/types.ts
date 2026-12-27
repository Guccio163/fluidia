export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';

/** Zapis poziomu: każda fiolka to napis od dna do góry, litera = kolor (A, B, C...). */
export interface LevelDef {
  /** Stały identyfikator. Zmieniony poziom dostaje nowy identyfikator. */
  id: string;
  order: number;
  difficulty: Difficulty;
  /** Liczba warstw mieszczących się w każdej fiolce tego poziomu. */
  capacity: number;
  vials: string[];
  /** Maska ukrytych warstw, np. "110" = dwie dolne warstwy zakryte. */
  hidden?: string[];
  /** Liczba ruchów w najlepszym rozwiązaniu znalezionym przez solver. */
  par: number;
  /** Układy tego samego poziomu dla słabszych i lepszych graczy. */
  easier?: Layout;
  harder?: Layout;
}

export type Layout = Pick<LevelDef, 'id' | 'capacity' | 'vials' | 'hidden' | 'par'>;

/** Który układ dostaje gracz: lżejszy, zwykły czy trudniejszy. */
export type Track = -1 | 0 | 1;

export interface Cell {
  color: number;
  hidden: boolean;
}

export type Vial = readonly Cell[];

export interface Board {
  capacity: number;
  vials: readonly Vial[];
}

export interface Move {
  from: number;
  to: number;
  count: number;
  color: number;
}
