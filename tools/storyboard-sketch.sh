#!/usr/bin/env bash
# Renders the storyboard sketches (tools/storyboard-sketch.js) to files/videos/process/<film>/sbNN.jpg.
# Needs Chrome and an ffmpeg; FFMPEG defaults to the one in D:/Rekreacije.
set -e
cd "$(dirname "$0")/.."
FFMPEG=${FFMPEG:-/d/Rekreacije/node_modules/ffmpeg-static/ffmpeg.exe}
CHROME=${CHROME:-"/c/Program Files/Google/Chrome/Application/chrome.exe"}
tmp=$(mktemp -d)
node tools/storyboard-sketch.js "$tmp"
for f in "$tmp"/*.html; do
  n=$(basename "$f" .html); film=${n%-*}; num=${n##*-}
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --user-data-dir="$(cygpath -w "$tmp/chr")" --window-size=1600,900 --screenshot="$(cygpath -w "$tmp/$n.png")" "file:///$(cygpath -m "$f")" >/dev/null 2>&1
  "$FFMPEG" -v error -y -i "$tmp/$n.png" -vf scale=1280:720:flags=lanczos -q:v 3 "files/videos/process/$film/sb$num.jpg"
done
rm -rf "$tmp"
