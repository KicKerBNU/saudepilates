#!/usr/bin/env bash
# Records 3 App Store preview videos and exports at 886×1920 px (portrait).
# Apple App Store 6.7" preview spec: 886×1920 or 1920×886, H.264, 15–30 seconds.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/AppStoreScreenshots/previews"
SIMULATOR_UDID="DFA0D9A6-8204-441B-97A0-14C44960C59D"
BUNDLE_ID="com.saudepilates.app"
DURATION=18
PREVIEW_WIDTH=886
PREVIEW_HEIGHT=1920

PREVIEW_TITLES=(
  "preview-01-gestao"
  "preview-02-pagamentos"
  "preview-03-agenda-pessoas"
)

encode_preview() {
  local source="$1"
  local target="$2"
  # Simulator recordings often have broken silent audio and very low fps.
  # Apple requires H.264, 886×1920, 15–30s, 30fps; no audio track.
  ffmpeg -y -loglevel error -i "$source" \
    -vf "fps=30,scale=${PREVIEW_WIDTH}:${PREVIEW_HEIGHT}" \
    -c:v libx264 -profile:v high -level 4.0 \
    -pix_fmt yuv420p -r 30 -an \
    -movflags +faststart \
    -t 30 \
    "$target"
}

mkdir -p "$OUT"
cd "$ROOT"

APP_PATH="$ROOT/.derivedData/Build/Products/Debug-iphonesimulator/SaudePilates.app"
if [[ ! -d "$APP_PATH" ]]; then
  echo "Run ./scripts/capture-app-store-screenshots.sh first (builds the app)."
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg is required. Install with: brew install ffmpeg"
  exit 1
fi

DEVICE_UDID="$SIMULATOR_UDID"
xcrun simctl boot "$DEVICE_UDID" 2>/dev/null || true
open -a Simulator --args -CurrentDeviceUDID "$DEVICE_UDID"
sleep 2
xcrun simctl install "$DEVICE_UDID" "$APP_PATH"

for i in 0 1 2; do
  RAW="$OUT/${PREVIEW_TITLES[$i]}-raw.mov"
  OUTFILE="$OUT/${PREVIEW_TITLES[$i]}.mov"
  echo "Recording ${PREVIEW_TITLES[$i]} (${DURATION}s)..."
  xcrun simctl terminate "$DEVICE_UDID" "$BUNDLE_ID" 2>/dev/null || true
  sleep 1
  xcrun simctl launch "$DEVICE_UDID" "$BUNDLE_ID" -AppStorePreview "$i"
  sleep 1
  xcrun simctl io "$DEVICE_UDID" recordVideo --codec=h264 --force "$RAW" &
  RECORD_PID=$!
  sleep "$DURATION"
  kill -INT "$RECORD_PID" 2>/dev/null || true
  wait "$RECORD_PID" 2>/dev/null || true
  xcrun simctl terminate "$DEVICE_UDID" "$BUNDLE_ID" 2>/dev/null || true
  echo "Encoding ${PREVIEW_WIDTH}×${PREVIEW_HEIGHT} @ 30fps (no audio)..."
  encode_preview "$RAW" "$OUTFILE"
  rm -f "$RAW"
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration -of csv=p=0 "$OUTFILE"
  echo "  → $OUTFILE"
done

echo ""
echo "Done — 3 app previews at ${PREVIEW_WIDTH}×${PREVIEW_HEIGHT}:"
ls -la "$OUT"/*.mov | grep -v raw
