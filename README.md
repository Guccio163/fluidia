# Fluidia

Gra logiczna w sortowanie kolorów (Expo, React Native, TypeScript) na Androida, web i w przyszłości iOS.

Projekt wymaga Node 24 (`nvm use`).

| Komenda | Co robi |
|---|---|
| `npm run web` | uruchamia grę w przeglądarce |
| `npm test` | testy silnika, solvera i wszystkich poziomów |
| `npm run typecheck` | sprawdza typy |
| `npm run levels:build` | tworzy od nowa `levels/levels.json` |

## Gdzie co jest

- `src/game/config.ts`: limity pomocy i progi gwiazdek
- `src/game/curve.ts`: krzywa trudności (kolory, wysokość fiolek, ukryte warstwy)
- `src/game/engine.ts`: zasady gry
- `src/game/solver.ts`, `src/game/generator.ts`: solver i generator poziomów
- `src/components/Vial.tsx`: rysowanie fiolki i animacja przelewania
- `src/theme.ts`: kolory i symbole
- `scripts/build-sounds.ts`: synteza efektów dźwiękowych

## APK na Androida

Wymaga Android SDK w `~/Library/Android/sdk` i Javy 17 (`JAVA_HOME`).

```bash
npx expo prebuild --platform android
cd android && ANDROID_HOME=~/Library/Android/sdk ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Plik powstaje w `android/app/build/outputs/apk/release/`. Na razie podpisuje go klucz testowy.
