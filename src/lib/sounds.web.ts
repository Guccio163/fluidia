import { Asset } from 'expo-asset';
import { sources, type Sound } from './soundFiles';

// Znaczniki <audio> potrafią na telefonie zatrzymać animację przy każdym odtworzeniu.
// Web Audio gra z gotowych próbek w pamięci, więc start dźwięku prawie nic nie kosztuje.
let context: AudioContext | null = null;
const buffers: Partial<Record<Sound, AudioBuffer>> = {};

export function prepareSounds() {
  if (context || typeof AudioContext === 'undefined') return;
  const created = new AudioContext();
  context = created;
  for (const name of Object.keys(sources) as Sound[]) {
    fetch(Asset.fromModule(sources[name]).uri)
      .then((r) => r.arrayBuffer())
      .then((data) => created.decodeAudioData(data))
      .then((buffer) => void (buffers[name] = buffer))
      .catch((e) => console.warn('Nie udało się wczytać dźwięku', name, e));
  }
  // Przeglądarka pozwala grać dopiero po pierwszym dotknięciu, a iPhone wstrzymuje dźwięk po powrocie do karty.
  const wake = () => {
    if (created.state !== 'running') created.resume().catch(() => {});
  };
  for (const event of ['pointerup', 'touchend', 'keydown']) document.addEventListener(event, wake, { capture: true, passive: true });
}

export function startSound(name: Sound) {
  const buffer = buffers[name];
  if (!context || !buffer) return;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.start();
}
