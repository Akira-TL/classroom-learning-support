#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
mkdir -p "$ROOT/logs"
export PYTHONUTF8=1
export UV_CACHE_DIR="$ROOT/logs/uv-cache"
export UV_PYTHON_INSTALL_DIR="$ROOT/logs/uv-python"
if ! command -v uv >/dev/null 2>&1; then
  export PATH="$(cygpath -u "$USERPROFILE/.local/bin"):$PATH"
fi
if ! command -v node >/dev/null 2>&1; then
  export PATH="$(cygpath -u "$LOCALAPPDATA/nvm/v24.22.2"):$PATH"
fi
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1 || ! command -v uv >/dev/null 2>&1; then
  echo "请先安装Node.js 24、npm、uv，并重新打开Git Bash。" >&2
  exit 2
fi
if [[ ! -f "$ROOT/.env" ]]; then cp "$ROOT/.env.example" "$ROOT/.env"; fi
uv sync --project "$ROOT/services/application" --frozen
npm --prefix "$ROOT/web" ci --no-audit --no-fund --cache "$ROOT/logs/npm-cache"
bash "$ROOT/scripts/init-demo.sh"
echo "准备完成。分别运行 bash scripts/run-api.sh 和 bash scripts/run-web.sh dev。"
