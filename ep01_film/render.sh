#!/usr/bin/env bash
set -euo pipefail
export NODE_PATH="$(npm root -g)"
cd "$(dirname "$0")"
node render.js "$@"
