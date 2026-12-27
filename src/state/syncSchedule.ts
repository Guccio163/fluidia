/** Kiedy wolno połączyć się z bazą. Osobno od reszty, żeby dało się to łatwo sprawdzić testem. */
export const BATCH_MS = 3 * 60_000;
/** Reguły bazy przyjmują najwyżej jeden zapis na minutę. */
export const MIN_WRITE_GAP_MS = 65_000;
const MAX_BACKOFF_MS = 60 * 60_000;

export interface SyncClock {
  lastWrite: number;
  failures: number;
  lastFailure: number;
}

/** Ile poczekać z następną próbą. urgent = gracz właśnie wychodzi z gry. */
export function waitBeforeSync(clock: SyncClock, now: number, urgent: boolean): number {
  const gap = clock.lastWrite + MIN_WRITE_GAP_MS - now;
  const backoff = clock.failures
    ? clock.lastFailure + Math.min(MAX_BACKOFF_MS, 60_000 * 2 ** (clock.failures - 1)) - now
    : 0;
  return Math.max(0, gap, backoff, urgent ? 0 : BATCH_MS);
}
