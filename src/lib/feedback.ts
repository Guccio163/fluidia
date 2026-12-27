import * as Haptics from 'expo-haptics';
import { getState } from '../state/store';
import type { Sound } from './soundFiles';
import { startSound } from './sounds';

export { prepareSounds } from './sounds';

export function playSound(name: Sound) {
  if (getState().settings.sound) startSound(name);
}

export function vibrate(kind: 'tap' | 'pour' | 'error' | 'complete' | 'win') {
  if (!getState().settings.vibration) return;
  const run = {
    tap: () => Haptics.selectionAsync(),
    pour: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
    error: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    complete: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
    win: () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  }[kind];
  run().catch(() => {});
}
