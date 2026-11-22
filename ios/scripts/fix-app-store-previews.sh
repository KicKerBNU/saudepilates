#!/usr/bin/env bash
# Re-encode App Store previews: 886×1920, H.264, 30fps, no audio (Apple-compliant).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/AppStoreScreenshots/previews"
PREVIEW_WIDTH=886
PREVIEW_HEIGHT=1920
MIN_DURATION=15
MAX_DURATION=30

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg required. Install: brew install ffmpeg"
  exit 1
fi

fix_preview() {
  local input="$1"
  local output="$2"
  local duration
  duration=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$input")
  duration=${duration%.*}

  # Trim to Apple's 15–30s window
  local trim_args=()
  if awk "BEGIN {exit !($duration > $MAX_DURATION)}"; then
    trim_args=(-t "$MAX_DURATION")
  elif awk "BEGIN {exit !($duration < $MIN_DURATION)}"; then
    trim_args=(-vf "fps=30,scale=${PREVIEW_WIDTH}:${PREVIEW_HEIGHT},tpad=stop_mode=clone:stop_duration=$((MIN_DURATION - duration))")
  else
    trim_args=(-vf "fps=30,scale=${PREVIEW_WIDTH}:${PREVIEW_HEIGHT}")
  fi

  ffmpeg -y -loglevel error -i "$input" \
    "${trim_args[@]}" \
    -c:v libx264 -profile:v high -level 4.0 \
    -pix_fmt yuv420p -r 30 \
    -an \
    -movflags +faststart \
    -metadata:s:v:0 handler_name="Video Handler" \
    "$output"
}

mkdir -p "$OUT"

for f in "$OUT"/preview-*.mov; do
  [[ -f "$f" ]] || continue
  [[ "$f" == *-fixed.mov ]] && continue
  base=$(basename "$f" .mov)
  tmp="$OUT/${base}-fixed.mov"
  echo "Fixing $base..."
  fix_preview "$f" "$tmp"
  mv "$tmp" "$f"
  ffprobe -v error -select_streams v:0 \
    -show_entries stream=width,height,r_frame_rate,duration \
    -show_entries format=duration \
    -of csv=p=0 "$f"
  echo "  → $f"
done

echo ""
echo "Done. Re-upload the 3 .mov files from:"
echo "  $OUT"
