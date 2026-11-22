#!/usr/bin/env bash
# Captures iPad 13-inch App Store screenshots (2064×2752 portrait).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/AppStoreScreenshots/ipad-13"
SIMULATOR_UDID="1456BC3D-2C20-40CD-906E-2E41E56820ED" # iPad Pro 13-inch (M5)
BUNDLE_ID="com.saudepilates.app"
TARGET_WIDTH=2064
TARGET_HEIGHT=2752

# Apple requires at least 1; capture 3 key screens for the listing.
PAGES=(0 1 2)
TITLES=("01-login" "02-dashboard" "03-agenda")

mkdir -p "$OUT"
cd "$ROOT"
xcodegen generate

echo "Building for iPad simulator..."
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
[[ -d "$APP_PATH" ]] || APP_PATH=$(find "$ROOT/.derivedData" -name 'SaudePilates.app' -path '*iphonesimulator*' | head -1)
[[ -d "$APP_PATH" ]] || { echo "Could not find SaudePilates.app"; exit 1; }

xcrun simctl boot "$SIMULATOR_UDID" 2>/dev/null || true
open -a Simulator --args -CurrentDeviceUDID "$SIMULATOR_UDID"
sleep 4
xcrun simctl install "$SIMULATOR_UDID" "$APP_PATH"

for i in "${!PAGES[@]}"; do
  page="${PAGES[$i]}"
  title="${TITLES[$i]}"
  echo "Capturing iPad ${title}..."
  xcrun simctl terminate "$SIMULATOR_UDID" "$BUNDLE_ID" 2>/dev/null || true
  sleep 1
  xcrun simctl launch "$SIMULATOR_UDID" "$BUNDLE_ID" -AppStoreScreenshot "$page"
  sleep 2
  RAW="$OUT/${title}-raw.png"
  xcrun simctl io "$SIMULATOR_UDID" screenshot "$RAW"
  sips -z "$TARGET_HEIGHT" "$TARGET_WIDTH" "$RAW" --out "$OUT/${title}.png" >/dev/null
  rm -f "$RAW"
  echo "  → $OUT/${title}.png"
done

echo ""
echo "Done — upload to App Store Connect → iPad 13-inch Display:"
ls -1 "$OUT"/*.png
