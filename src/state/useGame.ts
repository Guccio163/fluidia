import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { addEmptyVial, applyMove, createBoard, getMove, hasUsefulMove, isComplete, isLocked, isWon } from '../game/engine';
import type { Board, Layout, Move, Vial } from '../game/types';
import { MOVE_MS, pourMs, RETURN_MS } from '../components/Vial';
import { playSound, vibrate } from '../lib/feedback';

export interface ActivePour extends Move {
  id: number;
  /** Ukończenie pokazujemy dopiero, gdy ciecz wypełni fiolkę. */
  landed: boolean;
  before: Vial;
}

export interface Snapshot {
  board: Board;
  history: Board[];
  undos: number;
  extras: number;
}

/** Czym różni się zwykły poziom od codziennego wyzwania. */
export interface GameRules {
  /** Najwięcej ruchów. */
  limit: number;
  undos: number;
  extras: number;
  onWin: (moves: number) => void;
  /** Próba się nie udała, a gracz zaczyna od nowa albo wychodzi. */
  onFail?: () => void;
  /** Pozwala podmienić układ po przegranej, zanim gracz zacznie od nowa. */
  onRetry?: () => void;
  /** Plansza z przerwanej gry i miejsce na jej zachowanie przy wyjściu. */
  resume?: Snapshot | null;
  onLeave?: (game: Snapshot) => void;
}

const fresh = (level: Layout, rules: GameRules): Snapshot => ({
  board: createBoard(level),
  history: [],
  undos: rules.undos,
  extras: rules.extras,
});

/** Funkcja, która zawsze widzi aktualny stan, ale sama się nie zmienia, więc nie odświeża przycisków. */
function useStable<A extends unknown[]>(fn: (...args: A) => void): (...args: A) => void {
  const latest = useRef(fn);
  useLayoutEffect(() => {
    latest.current = fn;
  });
  return useCallback((...args: A) => latest.current(...args), []);
}

export function useGame(level: Layout, rules: GameRules) {
  const [game, setGame] = useState(() => rules.resume ?? fresh(level, rules));
  const [selected, setSelected] = useState<number | null>(null);
  const [pours, setPours] = useState<ActivePour[]>([]);
  const [shake, setShake] = useState<{ index: number; key: number }>({ index: -1, key: 0 });
  const [finished, setFinished] = useState(false);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const nextId = useRef(1);

  const later = useCallback((ms: number, run: () => void) => {
    const timer = setTimeout(() => {
      timers.current.delete(timer);
      run();
    }, ms);
    timers.current.add(timer);
  }, []);
  useEffect(() => {
    const all = timers.current;
    return () => all.forEach(clearTimeout);
  }, []);

  const won = isWon(game.board);
  const moves = game.history.length;
  const movesLeft = rules.limit - moves;
  const outOfMoves = !won && movesLeft <= 0;
  const stuck = useMemo(() => !won && !pours.length && !outOfMoves && !hasUsefulMove(game.board), [won, outOfMoves, pours.length, game.board]);

  const tap = useStable((index: number) => {
    if (won || outOfMoves) return;
    const { board } = game;
    const busy = pours.some((p) => p.from === index || p.to === index);
    const refuse = (i: number) => {
      setShake((s) => ({ index: i, key: s.key + 1 }));
      playSound('error');
      vibrate('error');
    };
    if (isLocked(board, index)) {
      if (!busy) refuse(index);
      return;
    }
    if (selected === null) {
      if (busy || !board.vials[index].length) return;
      if (isComplete(board.vials[index], board.capacity)) return;
      setSelected(index);
      playSound('select');
      vibrate('tap');
      return;
    }
    if (selected === index) {
      setSelected(null);
      return;
    }
    if (busy) return;
    const move = getMove(board, selected, index);
    if (!move) {
      // Dotknięcie innej niepasującej fiolki przenosi wybór na nią.
      if (board.vials[index].length && !isComplete(board.vials[index], board.capacity)) {
        refuse(selected);
        setSelected(index);
      } else {
        refuse(index);
        setSelected(null);
      }
      return;
    }
    const after = applyMove(board, move);
    counted.current = false;
    const id = nextId.current++;
    const completes = isComplete(after.vials[move.to], after.capacity);
    const wins = isWon(after);
    setGame((g) => ({ ...g, board: after, history: [...g.history, board] }));
    setSelected(null);
    setPours((p) => [...p, { ...move, id, landed: false, before: board.vials[move.from] }]);
    if (wins) rules.onWin(moves + 1);
    later(MOVE_MS - 40, () => {
      playSound('pour');
      vibrate('pour');
    });
    later(MOVE_MS + pourMs(move.count) + 30, () => {
      setPours((p) => p.map((x) => (x.id === id ? { ...x, landed: true } : x)));
      if (completes) {
        playSound('complete');
        vibrate('complete');
      }
    });
    later(MOVE_MS + pourMs(move.count) + RETURN_MS + 20, () => setPours((p) => p.filter((x) => x.id !== id)));
    if (wins)
      later(MOVE_MS + pourMs(move.count) + RETURN_MS + 350, () => {
        setFinished(true);
        playSound('win');
        vibrate('win');
      });
  });

  const idle = !pours.length && !won;
  const undo = useStable(() => {
    if (!idle || !game.history.length || !game.undos) return;
    setSelected(null);
    setGame((g) => ({ ...g, board: g.history[g.history.length - 1], history: g.history.slice(0, -1), undos: g.undos - 1 }));
  });
  const addVial = useStable(() => {
    if (!idle || !game.extras) return;
    setSelected(null);
    // Dodatkowa fiolka zostaje także po cofnięciu ruchów.
    setGame((g) => ({ ...g, board: addEmptyVial(g.board), history: g.history.map(addEmptyVial), extras: g.extras - 1 }));
  });
  // Wyjście z ekranu po przegranej też kończy próbę, ale tej samej próby nie liczymy dwa razy.
  const counted = useRef(false);
  const leave = useStable(() => {
    if (!won && (outOfMoves || stuck) && !counted.current) rules.onFail?.();
    rules.onLeave?.(game);
  });
  useEffect(() => leave, [leave]);
  const restart = useStable(() => {
    if (pours.length) return;
    // Kto zaczyna od nowa po zużyciu połowy ruchów, też uznał tę próbę za nieudaną.
    if (!won && (outOfMoves || stuck || moves * 2 >= rules.limit)) {
      counted.current = true;
      rules.onFail?.();
      rules.onRetry?.();
    }
    setSelected(null);
    setFinished(false);
    setGame(fresh(level, rules));
  });

  return { ...game, selected, pours, shake, won, finished, moves, movesLeft, stuck,
    /** Panel przegranej pokazujemy dopiero, gdy skończy się ostatnie przelewanie. */
    lost: outOfMoves && !pours.length,
    idle, tap, undo, addVial, restart };
}
