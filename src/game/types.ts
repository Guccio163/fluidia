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
  /** Etykiety: litera jedynego koloru, który przyjmie dana fiolka, albo ''. */
  labels?: string[];
  /** Kłódki: litera koloru, którego ukończenie otwiera daną fiolkę, albo ''. */
  locks?: string[];
  /** Liczba ruchów w najlepszym rozwiązaniu znalezionym przez solver. */
  par: number;
  /** Numer finału, od 1. Finał ma własną nazwę. */
  finale?: number;
  /** Układy tego samego poziomu dla słabszych i lepszych graczy. */
  easier?: Layout;
  harder?: Layout;
}

/** Sam układ planszy, bez rozwiązania. */
export type Setup = Pick<LevelDef, 'capacity' | 'vials' | 'hidden' | 'labels' | 'locks'>;
export type Layout = Setup & Pick<LevelDef, 'id' | 'par'>;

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
  /** Numery kolorów etykiet i kłódek. Brak wpisu = zwykła fiolka. */
  labels: readonly (number | null)[];
  locks: readonly (number | null)[];
}

export interface Move {
  from: number;
  to: number;
  count: number;
  color: number;
}
