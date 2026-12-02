#!/usr/bin/env bash
# Colab / CPU: no GPU needed. Renders the four episodes one after another.
# Image sequences go to out/frames/<ep>/ first, so a reclaimed session only loses the current episode.
#   bash render_colab.sh          # all four
#   bash render_colab.sh ep2 ep4  # a subset
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -d node_modules ]; then npm install --no-audit --no-fund; fi

EPS=("$@")
if [ ${#EPS[@]} -eq 0 ]; then EPS=(ep1 ep2 ep3 ep4); fi
mkdir -p out/frames
rm -f out/concat.txt

for ep in "${EPS[@]}"; do
  file="projects/bundle/${ep}.json"
  npx tsx scripts/validate.ts "$file"
  npx tsx scripts/audit.ts "$file"
  npx remotion render src/index.ts Final "out/frames/${ep}" --sequence \
    --props="$file" --gl=swangle --concurrency="${REMOTION_CONCURRENCY:-1}" --image-format=jpeg
  ffmpeg -y -framerate 30 -i "out/frames/${ep}/element-%d.jpeg" \
    -c:v libx264 -crf 19 -preset veryfast -pix_fmt yuv420p -movflags +faststart "out/${ep}.mp4"
  echo "file 'out/${ep}.mp4'" >> out/concat.txt
  ls -la "out/${ep}.mp4"
done

if [ ${#EPS[@]} -gt 1 ]; then
  ffmpeg -y -f concat -safe 0 -i out/concat.txt -c copy out/jax_series.mp4
  ls -la out/jax_series.mp4
fi
