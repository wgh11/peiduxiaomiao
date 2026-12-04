#!/usr/bin/env bash
# Pi Android Harness - Termux bootstrap
# 用法: bash bootstrap.sh
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HARNESS_HOME="${PI_HARNESS_HOME:-$HOME/.pi-harness}"
PROJECTS_DIR="${PI_HARNESS_WORKSPACE:-$HOME/projects}"

info() { printf '\033[1;36m[harness]\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33m[harness]\033[0m %s\n' "$*"; }
die()  { printf '\033[1;31m[harness]\033[0m %s\n' "$*" >&2; exit 1; }

is_termux() {
  [ -n "${TERMUX_VERSION:-}" ] || [ -d /data/data/com.termux/files/usr ]
}

need_node() {
  command -v node >/dev/null 2>&1 || die "未找到 node。Termux 请先执行: pkg install nodejs"
  node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a < 22 || (a === 22 && b < 19)) { console.error("Node " + process.versions.node + " 太旧，需要 >= 22.19.0"); process.exit(1); }' \
    || die "Node 版本不满足 Pi 要求 (>= 22.19.0)"
}

has_cmd() { command -v "$1" >/dev/null 2>&1; }

install_runtime() {
  if is_termux; then
    info "检测到 Termux，安装/更新 nodejs git curl"
    pkg update -y >/dev/null 2>&1 || true
    pkg install -y nodejs git curl || die "pkg install 失败"
  else
    warn "未检测到 Termux，使用当前 Node/npm。"
  fi
}

install_pi() {
  info "安装 Pi (@earendil-works/pi-coding-agent) ..."
  npm install -g --ignore-scripts --no-audit --no-fund @earendil-works/pi-coding-agent

  info "安装 pi-web-simple ..."
  npm install -g --ignore-scripts --no-audit --no-fund pi-web-simple

  has_cmd pi || die "pi 未进入 PATH。检查 'npm prefix -g'，并把其 bin 目录加入 PATH。"
  has_cmd pi-web-simple || die "pi-web-simple 未进入 PATH。检查 'npm prefix -g'，并把其 bin 目录加入 PATH。"
}

prepare_config() {
  mkdir -p "$HOME/.pi/agent" "$HARNESS_HOME" "$PROJECTS_DIR"

  if [ ! -f "$HARNESS_HOME/providers.env" ]; then
    cp "$HERE/config/providers.env.example" "$HARNESS_HOME/providers.env"
  fi
  chmod 600 "$HARNESS_HOME/providers.env" 2>/dev/null || true

  if [ ! -f "$HOME/.pi/agent/AGENTS.md" ]; then
    cp "$HERE/config/AGENTS.md" "$HOME/.pi/agent/AGENTS.md"
  fi

}

install_shortcut() {
  if is_termux; then
    mkdir -p "$HOME/.shortcuts"
    cat > "$HOME/.shortcuts/Pi Harness.sh" <<EOF
#!/data/data/com.termux/files/usr/bin/bash
exec bash "$HERE/start.sh"
EOF
    chmod +x "$HOME/.shortcuts/Pi Harness.sh"
    info "已创建 Termux:Widget 快捷方式: ~/.shortcuts/Pi Harness.sh"
  fi
}

main() {
  info "Pi Android Harness bootstrap"
  install_runtime
  need_node
  info "Node $(node -v) / npm $(npm -v)"

  if [ "${PI_HARNESS_SKIP_INSTALL:-0}" != "1" ]; then
    install_pi
  fi

  prepare_config
  install_shortcut

  info "完成。"
  printf '\n下一步:\n'
  printf '  1) bash "%s/providers.sh"   配置多个供应商（订阅 / API key / 本地模型）\n' "$HERE"
  printf '  2) bash "%s/start.sh"       启动 Web UI\n' "$HERE"
  printf '  3) bash "%s/doctor.sh"      自检\n' "$HERE"
}

main "$@"
