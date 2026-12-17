#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out=out/film
for aspect in 1920x1080 1080x1920; do
  suffix=''
  web=1920:1080
  limit=3500k
  if [[ $aspect == 1080x1920 ]]; then
    suffix='-vertical'
    web=720:1280
    limit=1750k
  fi
  file=../public/v8/media/seven-hills-02$suffix
  ffmpeg -loglevel error -y -i "$out/$aspect.mp4" -i "$out/score.wav" \
    -c:v copy -c:a aac -b:a 256k -movflags +faststart "$out/seven-hills-$aspect.mp4"
  ffmpeg -loglevel error -y -i "$out/$aspect.mp4" -i "$out/score.wav" \
    -vf "scale=$web:flags=lanczos" -c:v libx264 -threads 6 -crf 23 -preset slow \
    -maxrate "$limit" -bufsize "$limit" -g 60 -pix_fmt yuv420p \
    -c:a aac -b:a 160k -movflags +faststart "$file.mp4"
  ffmpeg -loglevel error -y -i "$file.mp4" -frames:v 1 -q:v 2 "$file.jpg"
done
