#!/usr/bin/env bash
# Render the four JAX episodes with Remotion/three.js, then join them into one file.
#   bash render.sh            # all episodes
#   bash render.sh ep1 ep3    # only some
# Env: GL=angle|swangle (default angle, i.e. your GPU), CONCURRENCY (default 2), CRF (default 18)
set -euo pipefail

cd "$(dirname "$0")"
GL="${GL:-angle}"
CONCURRENCY="${CONCURRENCY:-2}"
CRF="${CRF:-18}"
EPS=("$@")
if [ ${#EPS[@]} -eq 0 ]; then EPS=(ep1 ep2 ep3 ep4); fi

mkdir -p out
rm -f out/concat.txt
[ -d node_modules ] || npm install

for ep in "${EPS[@]}"; do
  file="projects/bundle/${ep}.json"
  echo "== ${ep}: validating"
  npx tsx scripts/validate.ts "$file"
  npx tsx scripts/audit.ts "$file"

  frames="$(node -e "const j=require('./${file}');console.log(j.shots.shots.reduce((a,s)=>a+s.frames,0))")"
  echo "== ${ep}: ${frames} frames -> out/${ep}.mp4"
  rm -rf "out/frames/${ep}"
  npx remotion render src/index.ts Final "out/${ep}.mp4" \
    --props="$file" --gl="$GL" --concurrency="$CONCURRENCY" --image-format=jpeg --crf="$CRF"

  # a rendered episode must have exactly the frames the shot file asks for
  if command -v ffprobe >/dev/null; then
    got="$(ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of default=nw=1:nk=1 "out/${ep}.mp4")"
    if [ "$got" != "$frames" ]; then
      echo "FAIL ${ep}: ${got} frames rendered, ${frames} expected" >&2
      exit 1
    fi
    echo "ok ${ep}: ${got} frames"
  else
    echo "ok ${ep}: ${frames} frames (ffprobe not found, count not verified)"
  fi
  echo "file 'out/${ep}.mp4'" >> "out/concat.txt"
done

if [ ${#EPS[@]} -gt 1 ] && command -v ffmpeg >/dev/null; then
  echo "== joining $(cat out/concat.txt | wc -l) episodes -> out/jax_series.mp4"
  ffmpeg -y -f concat -safe 0 -i out/concat.txt -c copy out/jax_series.mp4
  echo "done: out/jax_series.mp4"
fi
