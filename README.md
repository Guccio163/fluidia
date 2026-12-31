# Fluidia

Gra logiczna w sortowanie kolorów (Expo, React Native, TypeScript) na Androida, web i w przyszłości iOS.

Projekt wymaga Node 24 (`nvm use`).

| Komenda | Co robi |
|---|---|
| `npm run web` | uruchamia grę w przeglądarce |
| `npm run build:web` | tworzy gotową stronę w `dist/` |
| `npm test` | testy silnika, solvera i wszystkich poziomów |
| `npm run typecheck` | sprawdza typy |
| `npm run test:firebase` | testy reguł bazy i synchronizacji na lokalnym emulatorze (wymaga Javy 21+) |
| `npm run levels -- …` | dodaje, zamienia, usuwa lub sprawdza pojedyncze poziomy |
| `npm run levels:build -- --force` | tworzy wszystkie poziomy od nowa, także te dodane ręcznie; `--from 50` zostawia poziomy 1–49 |

## Poziomy

```bash
npm run levels -- add --colors 8 --capacity 6 --difficulty hard --hidden half
npm run levels -- add --vials "ABAB,BABA,," --capacity 4 --difficulty easy
npm run levels -- replace --order 37 --colors 6 --difficulty medium
npm run levels -- remove --order 37
```

Każdy poziom ma układ zwykły oraz `easier` i `harder`. Gra sama wybiera jeden z nich po cichu, na podstawie ostatnich
wygranych i przegranych (`src/game/adapt.ts`). Poziomy dodane komendą mają tylko układ zwykły.

Od poziomu 50 (`src/game/curve.ts`) dochodzą:

- fiolki z etykietą (`labels`), które przyjmują jeden kolor;
- fiolki z kłódką (`locks`), które otwiera ukończenie wskazanego koloru;
- obrazki, czyli układy zaczynające się od wzoru;
- finały co 25 poziomów (`finale`) z własną nazwą.

Każdą z tych zasad i zakryte warstwy gra objaśnia oknem przy pierwszym spotkaniu, na dowolnym poziomie (`src/game/mechanics.ts`).

Komenda zapisze tylko poziom, który solver umie przejść. Litery w `--vials` to kolory od dna do góry.
Gra na telefonie raz dziennie pobiera nowe poziomy ze strony (`public/levels`), więc wystarczy opublikować stronę.

## Codzienne wyzwania

`levels/daily.json` ma jedno wyzwanie na każdy dzień od 31.12.2026 do 31.12.2027. Tworzy je `npm run daily:build`.
Każde ma motyw (`mode` w `src/game/daily.ts`), który mówi, co jest w nim trudne. Dzień zmienia się o północy u gracza.
Wyzwania są wbudowane w grę, więc kolejny rok wymaga nowego APK.

## Strona

https://guccio163.github.io/fluidia/. Każdy push na `main` uruchamia testy i publikuje stronę razem z poziomami.

## Konta i baza

- `src/config.ts`: konfiguracja Firebase i tryb gościa (tylko w przeglądarce)
- `src/state/account.ts`: logowanie i synchronizacja
- `firestore.rules`: reguły bazy. Po zmianie uruchom testy, a potem wklej je w konsoli Firebase

W `users` jest prywatny postęp, w `daily` prywatny wynik ostatniego wyzwania, a w `players` nick, poziom, seria i ostatni
czas widoczne w rankingach (tylko u osób, które ustawiły nick).
Nieodpowiedni nick usuniesz w konsoli Firebase, kasując jego dokument w `players`.

Gra czyta bazę raz przy starcie, a wyniki wysyła zbiorczo: co 3 minuty albo przy wyjściu.

## Gdzie co jest

- `src/game/config.ts`: limity pomocy i zapas ruchów
- `src/game/curve.ts`: krzywa trudności (kolory, wysokość fiolek, ukryte warstwy)
- `src/game/player.ts`: symulowany gracz, czyli miara trudności; cele są w `TARGETS` w `generator.ts`
- `src/game/engine.ts`: zasady gry
- `src/game/solver.ts`, `src/game/generator.ts`: solver i generator poziomów
- `src/components/Vial.tsx`: rysowanie fiolki i animacja przelewania
- `src/theme.ts`: kolory i symbole
- `scripts/build-sounds.ts`: synteza efektów dźwiękowych

## APK na Androida

Wymaga Android SDK w `~/Library/Android/sdk` i Javy 17 (`JAVA_HOME`).

```bash
npm run build:apk
```

Gotowy plik trafia do `apk/`. Skrypt podpisuje go kluczem z `~/Fluidia-klucz-podpisu` (inne miejsce: `FLUIDIA_KEY_DIR`).
Klucza i hasła nie wolno dodawać do repozytorium. Bez nich nie da się wydać aktualizacji, więc trzeba mieć ich kopię.

### Nowa wersja dla graczy

1. Zwiększ `version` i `android.versionCode` w `app.json` i zapisz zmiany w git.
2. Uruchom `npm run release`.

Skrypt wystawia APK na GitHub Releases, sprawdza, że da się je pobrać, i publikuje `public/app/version.json`.
Od tej chwili starsze wersje pokazują ekran aktualizacji i nie pozwalają grać dalej.

Wersja do Google Play nie może mieć tego mechanizmu ani uprawnienia `REQUEST_INSTALL_PACKAGES`.
