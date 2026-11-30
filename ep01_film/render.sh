#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p out

score() {
  python3 make_score.py
  ffmpeg -y -hide_banner -loglevel error -i score_raw.wav \
    -af "loudnorm=I=-17:TP=-2.5:LRA=11" -ar 44100 -ac 2 score.wav
  ffmpeg -hide_banner -nostats -i score.wav -filter_complex ebur128 -f null - 2>&1 | tail -12
}

still() {
  node render.js still "${1:-16.2}" "out/still_${1:-16.2}.png"
}

cover() {
  node render.js cover out/cover.png
}

video() {
  node render.js video out/ep01_silent.mp4
  ffmpeg -y -hide_banner -loglevel error -i out/ep01_silent.mp4 -i score.wav \
    -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart out/ep01_missing_sunday.mp4
  ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,r_frame_rate \
    -of default=nw=1 out/ep01_missing_sunday.mp4
}

case "${1:-all}" in
  score) score ;;
  still) shift; still "$@" ;;
  cover) cover ;;
  video) video ;;
  all) score; cover; video ;;
  *) echo "usage: ./render.sh [score|still <t>|cover|video|all]" ;;
esac
