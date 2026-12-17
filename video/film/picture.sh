#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=out/film
mkdir -p "$out"
python3 film/plates.py
python3 film/face.py
swiftc -O film/render.swift -o "$out/render"
for aspect in 1920x1080 1080x1920; do
  "$out/render" "${aspect%x*}" "${aspect#*x}" 6 | \
    ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgba -s "$aspect" -r 30 -i - \
      -vf scale=out_color_matrix=bt709:flags=lanczos,format=yuv420p \
      -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
      -c:v libx264 -threads 6 -preset fast -crf 13 "$out/$aspect.mp4"
done
