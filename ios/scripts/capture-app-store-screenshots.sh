#!/usr/bin/env bash
# Captures 10 App Store screenshots (1284×2778) from the iOS Simulator.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/AppStoreScreenshots"
SIMULATOR_UDID="DFA0D9A6-8204-441B-97A0-14C44960C59D"
SIMULATOR_NAME="iPhone 15 Pro Max"
BUNDLE_ID="com.saudepilates.app"
TARGET_WIDTH=1284
TARGET_HEIGHT=2778

TITLES=(
  "01-login"
  "02-dashboard"
  "03-agenda"
  "04-alunos"
  "05-professores"
  "06-registrar-pagamento"
  "07-pagamentos-mes"
  "08-visualizacao"
  "09-pessoas"
  "10-planos"
)

mkdir -p "$OUT"
cd "$ROOT"
xcodegen generate

echo "Building for simulator..."
xcodebuild \
  -project SaudePilates.xcodeproj \
  -scheme SaudePilates \
  -configuration Debug \
  -destination "platform=iOS Simulator,id=$SIMULATOR_UDID" \
  -derivedDataPath "$ROOT/.derivedData" \
  build \
  CODE_SIGNING_ALLOWED=NO \
  -quiet

APP_PATH="$ROOT/.derivedData/Build/Products/Debug-iphonesimulator/SaudePilates.app"
if [[ ! -d "$APP_PATH" ]]; then
  APP_PATH=$(find "$ROOT/.derivedData" -name 'SaudePilates.app' -path '*iphonesimulator*' | head -1)
fi
[[ -d "$APP_PATH" ]] || { echo "Could not find SaudePilates.app"; exit 1; }

DEVICE_UDID="$SIMULATOR_UDID"
echo "Booting $SIMULATOR_NAME..."
xcrun simctl boot "$DEVICE_UDID" 2>/dev/null || true
open -a Simulator --args -CurrentDeviceUDID "$DEVICE_UDID"
sleep 3
xcrun simctl install "$DEVICE_UDID" "$APP_PATH"

for i in "${!TITLES[@]}"; do
  echo "Capturing ${TITLES[$i]}..."
  xcrun simctl terminate "$DEVICE_UDID" "$BUNDLE_ID" 2>/dev/null || true
  sleep 1
  xcrun simctl launch "$DEVICE_UDID" "$BUNDLE_ID" -AppStoreScreenshot "$i"
  sleep 2
  RAW="$OUT/${TITLES[$i]}-raw.png"
  xcrun simctl io "$DEVICE_UDID" screenshot "$RAW"
  sips -z "$TARGET_HEIGHT" "$TARGET_WIDTH" "$RAW" --out "$OUT/${TITLES[$i]}.png" >/dev/null
  rm -f "$RAW"
done

echo ""
echo "Done — 10 screenshots:"
ls -1 "$OUT"/*.png | grep -v raw
