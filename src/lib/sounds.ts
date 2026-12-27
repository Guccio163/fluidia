import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { sources, type Sound } from './soundFiles';

/** Po dwa odtwarzacze na dźwięk, żeby szybkie ruchy nie ucinały poprzedniego. */
const pool: Partial<Record<Sound, { players: AudioPlayer[]; next: number }>> = {};

export function prepareSounds() {
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  for (const name of Object.keys(sources) as Sound[]) {
    pool[name] ??= { players: [createAudioPlayer(sources[name]), createAudioPlayer(sources[name])], next: 0 };
  }
}

export function startSound(name: Sound) {
  const entry = pool[name];
  if (!entry) return;
  const player = entry.players[entry.next];
  entry.next = (entry.next + 1) % entry.players.length;
  Promise.resolve(player.seekTo(0))
    .then(() => player.play())
    .catch(() => {});
}
