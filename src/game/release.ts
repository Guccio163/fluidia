/** Opis najnowszego wydania aplikacji na Androida, publikowany w public/app/version.json. */
export interface Release {
  /** Rosnący numer wydania. To jego porównujemy z zainstalowaną wersją. */
  versionCode: number;
  version: string;
  /** Rozmiar APK w bajtach, żeby odrzucić niepełne pobranie. */
  size: number;
}

export function isRelease(data: unknown): data is Release {
  const r = data as Release | null;
  return typeof r === 'object' && r !== null
    && Number.isInteger(r.versionCode) && r.versionCode > 0
    && typeof r.version === 'string' && /^\d+\.\d+\.\d+$/.test(r.version)
    && Number.isInteger(r.size) && r.size > 0;
}

/** Nieznanego numeru zainstalowanej wersji nie traktujemy jako starego, żeby nie zablokować gry przez pomyłkę. */
export const isNewer = (release: Release, installed: number) => installed > 0 && release.versionCode > installed;
