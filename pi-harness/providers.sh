#!/usr/bin/env bash
# Pi 多供应商配置：订阅 OAuth、API key、自定义/本地模型
# 用法: bash providers.sh [status|list|local-llamacpp|local-ollama]
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HARNESS_HOME="${PI_HARNESS_HOME:-$HOME/.pi-harness}"
ENV_FILE="$HARNESS_HOME/providers.env"
AGENT_DIR="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
MODELS_FILE="$AGENT_DIR/models.json"
PI_NPM_ROOT="$(npm root -g 2>/dev/null || true)"

mkdir -p "$HARNESS_HOME" "$AGENT_DIR"
if [ ! -f "$ENV_FILE" ]; then
  cp "$HERE/config/providers.env.example" "$ENV_FILE"
  chmod 600 "$ENV_FILE" 2>/dev/null || true
fi

# API key 类 provider 从 providers.env 加载；订阅类走 auth.json
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  . "$ENV_FILE"
  set +a
fi

pi_cli() {
  if command -v pi >/dev/null 2>&1; then
    pi "$@"
  elif [ -n "$PI_NPM_ROOT" ] && [ -f "$PI_NPM_ROOT/@earendil-works/pi-coding-agent/dist/bundle/cli.js" ]; then
    node "$PI_NPM_ROOT/@earendil-works/pi-coding-agent/dist/bundle/cli.js" "$@"
  else
    echo "未找到 pi，请先运行: bash bootstrap.sh" >&2
    return 127
  fi
}

check_one() {
  local provider="$1" out
  out="$(pi_cli auth check --provider "$provider" --json 2>/dev/null || true)"
  printf '%s' "$out" | node -e '
    let s = "";
    process.stdin.on("data", d => s += d).on("end", () => {
      try {
        const j = JSON.parse(s);
        process.stdout.write(j.status + (j.reason ? " (" + j.reason + ")" : ""));
      } catch { process.stdout.write("unknown"); }
    });
  '
}

status_all() {
  local providers=(
    anthropic openai openai-codex github-copilot
    deepseek google openrouter groq mistral xai nvidia
    kimi-coding zai opencode-go
    qwen-token-plan-individual xiaomi-token-plan-cn
    llamacpp ollama
  )
  printf '%-34s %s\n' "provider" "status"
  printf '%-34s %s\n' "----------------------------------" "------"
  local p
  for p in "${providers[@]}"; do
    printf '%-34s %s\n' "$p" "$(check_one "$p")"
  done
  echo
  echo "提示: 订阅凭证在 $AGENT_DIR/auth.json；API key 可在 $ENV_FILE；本地模型在 $MODELS_FILE"
}

list_models() {
  pi_cli --list-models 2>&1 | head -100
}

do_login() {
  local provider="$1" mode="$2"
  echo
  echo "==> 登录 $provider ($mode)"
  if [ ! -t 0 ]; then
    echo "登录需要交互式终端（TTY）。请在 Termux 终端里直接运行 bash providers.sh。"
    echo "无终端时，API key 可写入 providers.env（选项 3）后由 start.sh 自动加载。"
    return 1
  fi
  if [ "$mode" = "subscription" ]; then
    if ! pi_cli auth login "$provider"; then
      echo "浏览器流程未完成，改用无浏览器/设备码流程..."
      pi_cli auth login "$provider" --no-browser || {
        echo "登录失败: $provider"
        return 1
      }
    fi
  else
    pi_cli auth login "$provider" --api-key || {
      echo "保存 API key 失败: $provider"
      return 1
    }
  fi
  echo "状态: $(check_one "$provider")"
}

set_env_key() {
  local var="$1" value="$2"
  ENV_FILE="$ENV_FILE" VAR="$var" VALUE="$value" node <<'NODE'
const fs = require("fs");
const p = process.env.ENV_FILE;
const v = process.env.VAR;
const val = process.env.VALUE;
if (!/^[A-Z][A-Z0-9_]*$/.test(v)) {
  console.error("环境变量名不合法");
  process.exit(1);
}
if (val.includes("\n")) {
  console.error("key 不能包含换行");
  process.exit(1);
}
let s = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
const line = `export ${v}='${val.replace(/'/g, `'\''`)}'`;
const re = new RegExp("^export " + v + "=.*$", "m");
s = re.test(s) ? s.replace(re, line) : s.replace(/\s*$/, "\n") + line + "\n";
fs.writeFileSync(p, s, { mode: 0o600 });
NODE
  chmod 600 "$ENV_FILE" 2>/dev/null || true
  export "$var=$value"
  echo "已写入 $ENV_FILE: $var"
}

merge_local() {
  local provider="$1" base_url="$2" model_id="$3" model_name="$4"
  MODELS_FILE="$MODELS_FILE" PROVIDER="$provider" BASE_URL="$base_url" \
    MODEL_ID="$model_id" MODEL_NAME="$model_name" node <<'NODE'
const fs = require("fs");
const file = process.env.MODELS_FILE;
let doc = { $schema: "https://pi.dev/schemas/models.schema.json", providers: {} };
if (fs.existsSync(file)) {
  try {
    doc = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    console.error("models.json 不是合法 JSON: " + e.message);
    process.exit(1);
  }
}
doc.providers ||= {};
doc.providers[process.env.PROVIDER] = {
  name: process.env.PROVIDER + " (local)",
  baseUrl: process.env.BASE_URL,
  api: "openai-completions",
  apiKey: "local",
  models: [{
    id: process.env.MODEL_ID,
    name: process.env.MODEL_NAME,
    contextWindow: 32768,
    maxTokens: 4096
  }]
};
fs.writeFileSync(file, JSON.stringify(doc, null, 2) + "\n", { mode: 0o600 });
NODE
  chmod 600 "$MODELS_FILE" 2>/dev/null || true
  echo "已更新 $MODELS_FILE"
  echo
  pi_cli --list-models "$provider" 2>/dev/null | head -8 || true
}

subscription_menu() {
  cat <<'EOF'

订阅 / OAuth 登录（凭证写入 ~/.pi/agent/auth.json）
  1) openai          ChatGPT 计划（OpenAI API）
  2) openai-codex    ChatGPT / Codex
  3) github-copilot  GitHub Copilot
  4) kimi-coding     Kimi Code
  5) meta            Meta Muse
  6) xai             SuperGrok / X Premium
  0) 返回
EOF
  read -r -p "选择: " c
  case "$c" in
    1) do_login openai subscription ;;
    2) do_login openai-codex subscription ;;
    3) do_login github-copilot subscription ;;
    4) do_login kimi-coding subscription ;;
    5) do_login meta subscription ;;
    6) do_login xai subscription ;;
    0) return ;;
    *) echo "无效选择" ;;
  esac
}

apikey_menu() {
  cat <<'EOF'

API key 登录（凭证写入 ~/.pi/agent/auth.json；也可选 3 写入 providers.env）
  1) anthropic                    11) moonshotai
  2) openai                       12) minimax
  3) deepseek                     13) kimi-coding
  4) google (Gemini)              14) zai
  5) openrouter                   15) opencode-go
  6) groq                         16) qwen-token-plan-individual
  7) mistral                      17) xiaomi-token-plan-cn
  8) xai                          18) nvidia
  9) opencode
 10) zai-coding-cn
  0) 返回
EOF
  read -r -p "选择: " c
  case "$c" in
    1) do_login anthropic apikey ;;
    2) do_login openai apikey ;;
    3) do_login deepseek apikey ;;
    4) do_login google apikey ;;
    5) do_login openrouter apikey ;;
    6) do_login groq apikey ;;
    7) do_login mistral apikey ;;
    8) do_login xai apikey ;;
    9) do_login opencode apikey ;;
    10) do_login zai-coding-cn apikey ;;
    11) do_login moonshotai apikey ;;
    12) do_login minimax apikey ;;
    13) do_login kimi-coding apikey ;;
    14) do_login zai apikey ;;
    15) do_login opencode-go apikey ;;
    16) do_login qwen-token-plan-individual apikey ;;
    17) do_login xiaomi-token-plan-cn apikey ;;
    18) do_login nvidia apikey ;;
    0) return ;;
    *) echo "无效选择" ;;
  esac
}

local_menu() {
  cat <<'EOF'

本地模型（离线；需要先启动对应服务）
  1) llama.cpp    http://127.0.0.1:8080/v1，模型别名 local-coder
  2) Ollama       http://127.0.0.1:11434/v1，qwen2.5-coder:7b
  3) 两个都配置
  0) 返回
EOF
  read -r -p "选择: " c
  case "$c" in
    1) merge_local llamacpp "http://127.0.0.1:8080/v1" "local-coder" "Local Coder" ;;
    2) merge_local ollama "http://127.0.0.1:11434/v1" "qwen2.5-coder:7b" "Qwen2.5 Coder 7B" ;;
    3)
      merge_local llamacpp "http://127.0.0.1:8080/v1" "local-coder" "Local Coder"
      merge_local ollama "http://127.0.0.1:11434/v1" "qwen2.5-coder:7b" "Qwen2.5 Coder 7B"
      ;;
    0) return ;;
    *) echo "无效选择" ;;
  esac
}

main_menu() {
  while true; do
    cat <<'EOF'

Pi 多供应商配置
  1) 订阅 / OAuth 登录
  2) API key 登录
  3) 把 API key 写入 providers.env（可一次配多个，启动时自动加载）
  4) 配置本地模型（llama.cpp / Ollama）
  5) 查看所有供应商状态
  6) 列出当前可用模型
  0) 退出
EOF
    read -r -p "选择: " choice
    case "$choice" in
      1) subscription_menu ;;
      2) apikey_menu ;;
      3)
        read -r -p "环境变量名 (如 DEEPSEEK_API_KEY): " var
        read -r -s -p "Key: " key
        echo
        if [ -n "${var:-}" ] && [ -n "${key:-}" ]; then
          set_env_key "$var" "$key"
        else
          echo "已取消"
        fi
        unset key
        ;;
      4) local_menu ;;
      5) status_all ;;
      6) list_models ;;
      0) exit 0 ;;
      *) echo "无效选择" ;;
    esac
  done
}

case "${1:-}" in
  status) status_all ;;
  list) list_models ;;
  local-llamacpp) merge_local llamacpp "http://127.0.0.1:8080/v1" "local-coder" "Local Coder" ;;
  local-ollama) merge_local ollama "http://127.0.0.1:11434/v1" "qwen2.5-coder:7b" "Qwen2.5 Coder 7B" ;;
  "" ) main_menu ;;
  * ) echo "用法: bash providers.sh [status|list|local-llamacpp|local-ollama]" >&2; exit 1 ;;
esac
