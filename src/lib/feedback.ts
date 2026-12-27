import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import { getState } from '../state/store';

const sources = {
  pour: require('../../assets/sounds/pour.wav'),
  select: require('../../assets/sounds/select.wav'),
  error: require('../../assets/sounds/error.wav'),
  complete: require('../../assets/sounds/complete.wav'),
  win: require('../../assets/sounds/win.wav'),
};
type Sound = keyof typeof sources;

/** Po dwa odtwarzacze na dźwięk, żeby szybkie ruchy nie ucinały poprzedniego. */
const pool: Partial<Record<Sound, { players: AudioPlayer[]; next: number }>> = {};

export function prepareSounds() {
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  for (const name of Object.keys(sources) as Sound[]) {
    pool[name] ??= { players: [createAudioPlayer(sources[name]), createAudioPlayer(sources[name])], next: 0 };
  }
}

export function playSound(name: Sound) {
  const entry = pool[name];
  if (!getState().settings.sound || !entry) return;
  const player = entry.players[entry.next];
  entry.next = (entry.next + 1) % entry.players.length;
  Promise.resolve(player.seekTo(0))
    .then(() => player.play())
    .catch(() => {});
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
