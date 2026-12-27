/** Syntezuje efekty dźwiękowe gry do assets/sounds (własne dźwięki, bez licencji). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { rng } from '../src/game/generator';

const RATE = 44100;
type Wave = (t: number, i: number) => number;

function save(name: string, seconds: number, wave: Wave, gain = 0.8) {
  const n = Math.floor(seconds * RATE);
  const raw = Array.from({ length: n }, (_, i) => wave(i / RATE, i));
  const peak = Math.max(...raw.map(Math.abs), 1e-6);
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  raw.forEach((v, i) => {
    const fade = Math.min(1, i / 60, (n - i) / 400);
    buf.writeInt16LE(Math.round((v / peak) * gain * fade * 32767), 44 + i * 2);
  });
  writeFileSync(`assets/sounds/${name}.wav`, buf);
}

const sin = (f: number, t: number) => Math.sin(2 * Math.PI * f * t);
const bell = (f: number, t: number, decay = 5) =>
  t < 0 ? 0 : Math.exp(-t * decay) * (sin(f, t) + 0.4 * Math.exp(-t * 4) * sin(f * 2.76, t) + 0.25 * sin(f * 2, t));

mkdirSync('assets/sounds', { recursive: true });

// Przelewanie: krótkie bąbelki o rosnącym tonie na tle miękkiego szumu.
const rand = rng('pour');
const bubbles = Array.from({ length: 26 }, (_, i) => ({
  at: 0.02 + (i / 26) * 0.72 + rand() * 0.02,
  f: 340 + (i / 26) * 420 + rand() * 240,
  a: 0.4 + rand() * 0.6,
}));
let low = 0;
save('pour', 0.9, (t) => {
  low += 0.06 * (rand() * 2 - 1 - low);
  let v = low * 0.9 * Math.sin(Math.PI * Math.min(1, t / 0.9));
  for (const b of bubbles) {
    const d = t - b.at;
    if (d > 0 && d < 0.12) v += b.a * 0.5 * Math.exp(-d * 45) * Math.sin(2 * Math.PI * (b.f * d + b.f * 3 * d * d));
  }
  return v;
}, 0.6);
save('select', 0.12, (t) => Math.exp(-t * 40) * (sin(720 + t * 900, t) + 0.3 * sin(1900, t)), 0.35);
save('error', 0.24, (t) => Math.exp(-t * 14) * (sin(170 - t * 160, t) + 0.35 * sin(255 - t * 200, t)), 0.55);
save('complete', 1.1, (t) => bell(784, t) + bell(988, t - 0.08) + bell(1175, t - 0.16) + 0.8 * bell(1568, t - 0.24), 0.6);
const tune: [number, number][] = [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.42], [784, 0.42], [1319, 0.62], [1047, 0.62], [1568, 0.82]];
save('win', 2.4, (t) => tune.reduce((s, [f, at]) => s + bell(f, t - at, 2.6), 0), 0.7);
