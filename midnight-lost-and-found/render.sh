#!/usr/bin/env bash
set -e
export NODE_PATH="$(npm root -g)"
cd "$(dirname "$0")"
node render.js "$@"
