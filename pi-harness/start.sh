#!/usr/bin/env bash
# 启动 Pi Harness Web UI（只监听 127.0.0.1）
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HARNESS_HOME="${PI_HARNESS_HOME:-$HOME/.pi-harness}"
PORT="${PI_HARNESS_PORT:-5319}"
WORKSPACE="${PI_HARNESS_WORKSPACE:-$HOME/projects}"
LOG="$HARNESS_HOME/pi-web-simple.log"
PID_FILE="$HARNESS_HOME/pi-web-simple.pid"
ENV_FILE="$HARNESS_HOME/providers.env"

mkdir -p "$HARNESS_HOME" "$WORKSPACE" "$HOME/.pi/agent"

if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
fi

if command -v termux-wake-lock >/dev/null 2>&1; then
  termux-wake-lock 2>/dev/null || true
fi

if [ -f "$PID_FILE" ] && kill -0 "$(cat "$PID_FILE" 2>/dev/null)" 2>/dev/null; then
  echo "已经在运行: pid $(cat "$PID_FILE")"
else
  WEB_JS="$(npm root -g 2>/dev/null)/pi-web-simple/bin/pi-web-simple.js"
  if [ ! -f "$WEB_JS" ]; then
    WEB_JS="$(command -v pi-web-simple 2>/dev/null || true)"
  fi
  [ -n "$WEB_JS" ] || { echo "未找到 pi-web-simple，请先运行: bash bootstrap.sh" >&2; exit 1; }

  PI_WEB_SIMPLE_OPEN=0 \
  PI_WEB_SIMPLE_PORT="$PORT" \
  PI_WEB_SIMPLE_WORKSPACE_DIR="$WORKSPACE" \
  nohup node "$WEB_JS" > "$LOG" 2>&1 &

  echo $! > "$PID_FILE"
  echo "已启动: pid $(cat "$PID_FILE")"
fi

for _ in $(seq 1 40); do
  if node -e "fetch('http://127.0.0.1:$PORT/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

URL="http://127.0.0.1:$PORT/"
echo "URL:  $URL"
echo "日志: $LOG"
echo "工作区: $WORKSPACE"

if command -v termux-open-url >/dev/null 2>&1; then
  termux-open-url "$URL" 2>/dev/null || true
fi
