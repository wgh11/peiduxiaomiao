#!/usr/bin/env bash
# 停止 Pi Harness Web UI
set -uo pipefail

HARNESS_HOME="${PI_HARNESS_HOME:-$HOME/.pi-harness}"
PID_FILE="$HARNESS_HOME/pi-web-simple.pid"

if [ -f "$PID_FILE" ]; then
  pid="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [ -n "${pid:-}" ] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    echo "已停止: pid $pid"
  else
    echo "进程不在运行"
  fi
  rm -f "$PID_FILE"
else
  pkill -f 'pi-web-simple/bin/pi-web-simple.js' 2>/dev/null || true
  echo "已按进程名停止（如果有）"
fi

if command -v termux-wake-unlock >/dev/null 2>&1; then
  termux-wake-unlock 2>/dev/null || true
fi
