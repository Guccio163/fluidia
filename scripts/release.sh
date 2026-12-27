#!/bin/bash
# Wydaje wersję z app.json: buduje APK, wystawia je na GitHub Releases i dopiero potem każe starym wersjom się zaktualizować.
# Kolejność jest ważna: gracze zostają zablokowani dopiero, gdy plik na pewno da się pobrać.
set -euo pipefail
cd "$(dirname "$0")/.."
REPO=Guccio163/fluidia
MANIFEST=public/app/version.json
VERSION=$(node -p "require('./app.json').expo.version")
CODE=$(node -p "require('./app.json').expo.android.versionCode")
LAST=$([ -f "$MANIFEST" ] && node -p "require('./$MANIFEST').versionCode" || echo 0)
APK="apk/fluidia-$VERSION.apk"
URL="https://github.com/$REPO/releases/download/v$VERSION/fluidia.apk"
push() { GIT_TERMINAL_PROMPT=0 git -c credential.helper= -c credential.helper='!gh auth git-credential' push origin main; }

[ "$(git branch --show-current)" = main ] || { echo "Przejdź na gałąź main"; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo "Najpierw zapisz zmiany w git"; exit 1; }
[ "$CODE" -gt "$LAST" ] || { echo "Zwiększ android.versionCode w app.json (ostatnio wydany: $LAST)"; exit 1; }
if gh release view "v$VERSION" -R "$REPO" >/dev/null 2>&1; then echo "Wydanie v$VERSION już istnieje, zwiększ version w app.json"; exit 1; fi

npm run typecheck
npm test
./scripts/build-apk.sh
push

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
cp "$APK" "$TMP/fluidia.apk"
gh release create "v$VERSION" "$TMP/fluidia.apk" -R "$REPO" --target "$(git rev-parse HEAD)" --title "Fluidia $VERSION" --notes "${NOTES:-Fluidia $VERSION na Androida.}"
curl -fsSL --retry 5 --retry-all-errors -o "$TMP/check.apk" "$URL"
cmp "$TMP/check.apk" "$APK" || { echo "Pobrany plik różni się od zbudowanego. Starych wersji nie blokuję."; exit 1; }

mkdir -p "$(dirname "$MANIFEST")"
printf '{"versionCode":%s,"version":"%s","size":%s}\n' "$CODE" "$VERSION" "$(stat -f%z "$APK")" > "$MANIFEST"
git add "$MANIFEST"
git commit -m "Wydaj wersję $VERSION"
push
echo "Gotowe. Link do pobrania: https://github.com/$REPO/releases/latest/download/fluidia.apk"
