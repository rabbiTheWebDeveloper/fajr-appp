#!/usr/bin/env bash
# ============================================================================
#  Builds the Google Play Store Android App Bundle (.aab) for Fajr Academy
#  on macOS / Linux.
#
#  Usage:   npm run build:aab:mac   (or ./scripts/build-aab.sh)
#  Output:  dist/FajrAcademy-<version>.aab
# ============================================================================
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_DIR"

if [ ! -f "$PROJECT_DIR/node_modules/expo/package.json" ]; then
  echo "Dependencies are missing. Run: npm install --legacy-peer-deps"
  exit 1
fi

if [ ! -f "$PROJECT_DIR/android/gradlew" ]; then
  echo "[prep] Generating the native Android project..."
  npx expo prebuild --platform android --no-install
fi

# Auto-detect ANDROID_HOME on macOS if not already set
if [ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/Library/Android/sdk" ]; then
  export ANDROID_HOME="$HOME/Library/Android/sdk"
fi

if [ ! -f "$PROJECT_DIR/android/local.properties" ] && [ -n "${ANDROID_HOME:-}" ]; then
  echo "sdk.dir=$ANDROID_HOME" > "$PROJECT_DIR/android/local.properties"
fi

echo "[build] Building Google Play Release App Bundle (.aab)..."
chmod +x "$PROJECT_DIR/android/gradlew"
(cd "$PROJECT_DIR/android" && ./gradlew bundleRelease --console=plain "$@")

APP_VERSION="$(node -p "require('./app.json').expo.version")"
mkdir -p "$PROJECT_DIR/dist"
cp -f "$PROJECT_DIR/android/app/build/outputs/bundle/release/app-release.aab" "$PROJECT_DIR/dist/FajrAcademy-$APP_VERSION.aab"

echo ""
echo "================================================================"
echo "BUILD SUCCESSFUL"
echo "Google Play Bundle: $PROJECT_DIR/dist/FajrAcademy-$APP_VERSION.aab"
echo "================================================================"
