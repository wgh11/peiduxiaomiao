#!/usr/bin/env bash
# Pi Android Harness 自检
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HARNESS_HOME="${PI_HARNESS_HOME:-$HOME/.pi-harness}"
PORT="${PI_HARNESS_PORT:-5319}"
AGENT_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
WORKSPACE="${PI_HARNESS_WORKSPACE:-$HOME/projects}"
PI_NPM_ROOT="$(npm root -g 2>/dev/null || true)"

pi_cli() {
  if command -v pi >/dev/null 2>&1; then
    pi "$@"
  else
    node "$PI_NPM_ROOT/@earendil-works/pi-coding-agent/dist/bundle/cli.js" "$@"
  fi
}

ok()   { printf '  [ok]   %s\n' "$*"; }
warn() { printf '  [warn] %s\n' "$*"; }
bad()  { printf '  [fail] %s\n' "$*"; }

echo "== 运行时 =="
if command -v node >/dev/null 2>&1; then
  ok "node $(node -v)  npm $(npm -v)"
else
  bad "未找到 node"
fi

if command -v pi >/dev/null 2>&1; then
  ok "pi $(pi --version 2>/dev/null | head -1)"
elif [ -n "$PI_NPM_ROOT" ] && [ -f "$PI_NPM_ROOT/@earendil-works/pi-coding-agent/dist/bundle/cli.js" ]; then
  ok "pi (npm root)"
else
  bad "未找到 pi"
fi

if [ -f "$(npm root -g 2>/dev/null)/pi-web-simple/bin/pi-web-simple.js" ] || command -v pi-web-simple >/dev/null 2>&1; then
  ok "pi-web-simple"
else
  bad "未找到 pi-web-simple"
fi

echo
echo "== 环境 =="
[ -n "${TERMUX_VERSION:-}" ] && ok "Termux $TERMUX_VERSION" || warn "不在 Termux（平板请用 Termux 运行）"
[ -d "$WORKSPACE" ] && ok "工作区 $WORKSPACE" || warn "工作区不存在: $WORKSPACE"
[ -f "$AGENT_DIR/auth.json" ] && ok "auth.json 存在" || warn "auth.json 不存在（还没登录过 provider）"
[ -f "$HARNESS_HOME/providers.env" ] && ok "providers.env 存在" || warn "providers.env 不存在"

if [ -f "$AGENT_DIR/auth.json" ]; then
  perm="$(stat -c '%a' "$AGENT_DIR/auth.json" 2>/dev/null || echo '?')"
  [ "$perm" = "600" ] && ok "auth.json 权限 600" || warn "auth.json 权限 $perm（建议 chmod 600）"
fi
if [ -f "$HARNESS_HOME/providers.env" ]; then
  perm="$(stat -c '%a' "$HARNESS_HOME/providers.env" 2>/dev/null || echo '?')"
  [ "$perm" = "600" ] && ok "providers.env 权限 600" || warn "providers.env 权限 $perm（建议 chmod 600）"
fi

echo
echo "== 本地服务 =="
if node -e "fetch('http://127.0.0.1:$PORT/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" >/dev/null 2>&1; then
  ok "http://127.0.0.1:$PORT/ 可访问"
else
  warn "http://127.0.0.1:$PORT/ 未启动（运行 bash start.sh）"
fi

probe() {
  node -e "fetch(process.argv[1], { signal: AbortSignal.timeout(2000) }).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" "$1" >/dev/null 2>&1
}
if [ -f "$AGENT_DIR/models.json" ]; then
  grep -q '"llamacpp"' "$AGENT_DIR/models.json" 2>/dev/null && {
    probe "http://127.0.0.1:8080/v1/models" && ok "llama.cpp 8080 可访问" || warn "llama.cpp 未启动 (127.0.0.1:8080)"
  }
  grep -q '"ollama"' "$AGENT_DIR/models.json" 2>/dev/null && {
    probe "http://127.0.0.1:11434/api/tags" && ok "Ollama 11434 可访问" || warn "Ollama 未启动 (127.0.0.1:11434)"
  }
fi

echo
echo "== 供应商状态 =="
providers=(
  anthropic openai openai-codex github-copilot
  deepseek google openrouter groq mistral xai nvidia
  kimi-coding zai opencode-go
  qwen-token-plan-individual xiaomi-token-plan-cn
  llamacpp ollama
)
printf '  %-34s %s\n' "provider" "status"
for p in "${providers[@]}"; do
  out="$(pi_cli auth check --provider "$p" --json 2>/dev/null || true)"
  status="$(printf '%s' "$out" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const j=JSON.parse(s);process.stdout.write(j.status+(j.reason?" ("+j.reason+")":""))}catch{process.stdout.write("unknown")}})')"
  printf '  %-34s %s\n' "$p" "$status"
done
echo "  (ready 只代表凭证就绪；本地模型是否启动看上面的“本地服务”)"

echo
echo "== 提示 =="
echo "  - 长任务/后台运行: 在三星设置里把 Termux 设为“不受限制”，并保持 termux-wake-lock。"
echo "  - Android 12+ 如果频繁被 SIGKILL，可在电脑上执行一次:"
echo "      adb shell settings put global settings_enable_monitor_phantom_procs false"
echo "      adb shell \"/system/bin/device_config put activity_manager max_phantom_processes 2147483647\""
echo "  - 服务只应监听 127.0.0.1，不要改成 0.0.0.0。"
