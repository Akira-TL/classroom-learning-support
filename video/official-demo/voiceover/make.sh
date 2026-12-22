#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ ! -x .venv/bin/python ]; then
  uv venv .venv --python 3.12 -q
  uv pip install --python .venv/bin/python kokoro-onnx soundfile
fi
export HYPERFRAMES_PYTHON="$PWD/.venv/bin/python"
while IFS='|' read -r id text; do
  npx -y hyperframes@0.10.46 tts "$text" --voice zf_xiaobei --speed 1.15 --output "assets/vo-$id.wav"
done < voiceover/lines.txt
