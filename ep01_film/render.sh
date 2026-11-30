#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
export NODE_PATH=/workspace/node_modules

case "${1:-video}" in
  score)
    python3 make_score.py
    ffmpeg -y -v error -i score_raw.wav -af "loudnorm=I=-17:TP=-2.5:LRA=11" -ar 48000 -ac 2 score.wav
    ffmpeg -v error -i score.wav -af ebur128=peak=true -f null - 2>&1 | tail -12
    ;;
  still)
    node render.js still "${2:-2.0}" "out/still_${2:-2.0}.png"
    ;;
  cover)
    node render.js cover out/cover.png
    ;;
  video)
    node render.js video out/ep01_silent.mp4
    ffmpeg -y -v error -i out/ep01_silent.mp4 -i score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart out/ep01_missing_sunday.mp4
    ffprobe -v error -show_entries format=duration,size -show_entries stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames -of default=noprint_wrappers=1 out/ep01_missing_sunday.mp4
    ;;
esac
