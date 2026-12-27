#!/bin/bash
# Buduje apk/fluidia-<wersja>.apk podpisane docelowym kluczem. Klucz i hasło leżą poza projektem.
set -euo pipefail
cd "$(dirname "$0")/.."
KEY_DIR="${FLUIDIA_KEY_DIR:-$HOME/Fluidia-klucz-podpisu}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
[ -f "$KEY_DIR/fluidia-release.jks" ] && [ -f "$KEY_DIR/haslo.txt" ] || { echo "Brak klucza podpisu w $KEY_DIR"; exit 1; }
VERSION=$(node -p "require('./app.json').expo.version")
TOOLS=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)

npx expo prebuild --platform android --no-install
(cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a)
mkdir -p apk
OUT="apk/fluidia-$VERSION.apk"
"$TOOLS/apksigner" sign --ks "$KEY_DIR/fluidia-release.jks" --ks-key-alias fluidia --ks-pass "file:$KEY_DIR/haslo.txt" \
  --out "$OUT" android/app/build/outputs/apk/release/app-release.apk
rm -f "$OUT.idsig"
"$TOOLS/apksigner" verify --print-certs "$OUT" | grep "SHA-1"
ls -lh "$OUT"
