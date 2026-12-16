#!/usr/bin/env bash
# Build a partner APK flavor: blaffa | turaincash | yapson
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
FLAVOR="${1:-blaffa}"
case "$FLAVOR" in
  blaffa|turaincash|yapson) ;;
  *) echo "Usage: $0 blaffa|turaincash|yapson"; exit 1 ;;
esac

export JAVA_HOME="${JAVA_HOME:-/Library/Java/JavaVirtualMachines/temurin-21.jdk/Contents/Home}"
cd "$ROOT"

ENV_FILE=".env.${FLAVOR}"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE"; exit 1
fi
cp "$ENV_FILE" .env.local
echo "→ Brand $FLAVOR ($(grep NEXT_PUBLIC_BRAND .env.local))"

# Capacitor appId/name per flavor
node <<NODE
const fs = require('fs');
const flavor = process.env.FLAVOR || '$FLAVOR';
const map = {
  blaffa: { appId: 'com.connectpro.partnerapp', appName: 'Blaffa Pay Partner' },
  turaincash: { appId: 'com.turaincash.modulepartner', appName: 'TurainCash Partner' },
  yapson: { appId: 'net.yapson.partner', appName: 'Yapson Partner' },
};
const m = map[flavor];
let src = fs.readFileSync('capacitor.config.ts', 'utf8');
src = src.replace(/appId:\s*"[^"]+"/, \`appId: "\${m.appId}"\`);
src = src.replace(/appName:\s*"[^"]+"/, \`appName: "\${m.appName}"\`);
fs.writeFileSync('capacitor.config.ts', src);
console.log('capacitor', m);
NODE
FLAVOR="$FLAVOR"

# Site de la marque chargé par l'APK (WebView distante). Vide = pages embarquées.
case "$FLAVOR" in
  blaffa) export CAP_SERVER_URL="https://blaffa-partner-app.vercel.app" ;;
  *) export CAP_SERVER_URL="" ;;
esac
echo "→ CAP_SERVER_URL=${CAP_SERVER_URL:-<embarqué>}"

npm run build
npx cap sync android

case "$FLAVOR" in
  blaffa) GRADLE_TASK=assembleBlaffaRelease ;;
  turaincash) GRADLE_TASK=assembleTuraincashRelease ;;
  yapson) GRADLE_TASK=assembleYapsonRelease ;;
esac

cd android
./gradlew "$GRADLE_TASK"
APK=$(find app/build/outputs/apk/"$FLAVOR"/release -name "*.apk" 2>/dev/null | head -1 || true)
if [[ -z "${APK:-}" ]]; then
  APK=$(find app/build/outputs/apk -name "Partner-${FLAVOR}-*.apk" | head -1 || true)
fi
if [[ -z "${APK:-}" ]]; then
  echo "APK not found for $FLAVOR"; exit 1
fi
VERSION=$(grep -m1 -oE 'versionName "[^"]+"' "$ROOT/android/app/build.gradle" | cut -d\" -f2)
OUT="$ROOT/Partner-${FLAVOR}-${VERSION}.apk"
cp -f "$APK" "$OUT"
# Après régénération : supprimer les anciens APK de ce flavor (autres versions).
for old in "$ROOT"/Partner-"${FLAVOR}"-*.apk; do
  [[ "$old" != "$OUT" && -f "$old" ]] && rm -f "$old" && echo "removed $(basename "$old")"
done
ls -lh "$OUT"
echo "OK $OUT"
