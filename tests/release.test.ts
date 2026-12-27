import { describe, expect, it } from 'vitest';
import app from '../app.json';
import { isNewer, isRelease } from '../src/game/release';

const release = { versionCode: 5, version: '1.2.0', size: 1000 };

describe('nowa wersja aplikacji', () => {
  it('blokuje tylko starsze wersje', () => {
    expect(isNewer(release, 4)).toBe(true);
    expect(isNewer(release, 5)).toBe(false);
    expect(isNewer(release, 6)).toBe(false);
    expect(isNewer(release, 0)).toBe(false);
  });
  it('odrzuca zły opis wersji', () => {
    expect(isRelease(release)).toBe(true);
    for (const bad of [null, 'x', {}, { ...release, versionCode: '5' }, { ...release, version: '../x' }, { ...release, size: 0 }])
      expect(isRelease(bad)).toBe(false);
  });
  it('numer wydania jest ustawiony w app.json', () => {
    expect(app.expo.android.versionCode).toBeGreaterThan(0);
  });
});
