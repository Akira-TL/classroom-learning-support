#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
mkdir -p "$ROOT/logs"
export PYTHONUTF8=1
export UV_CACHE_DIR="$ROOT/logs/uv-cache"
if ! command -v uv >/dev/null 2>&1; then
  export PATH="$(cygpath -u "$USERPROFILE/.local/bin"):$PATH"
fi
cd "$ROOT/services/application"
uv run --frozen --env-file "$ROOT/.env" -m teaching.submission_demo import "$@" \
  2>&1 | tee -a "$ROOT/logs/init-demo.log"
