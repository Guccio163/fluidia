export interface Progress {
  /** Numer poziomu, na którym gracz teraz jest. Wszystkie wcześniejsze ukończył. */
  unlocked: number;
}

export const emptyProgress: Progress = { unlocked: 1 };

/** Łączy postęp z dwóch urządzeń. Nic się nigdy nie cofa. */
export const mergeProgress = (a: Progress, b: Progress): Progress => ({ unlocked: Math.max(a.unlocked, b.unlocked) });

export const sameProgress = (a: Progress, b: Progress) => a.unlocked === b.unlocked;
