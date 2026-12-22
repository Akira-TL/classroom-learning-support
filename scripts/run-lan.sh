#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
RUN="$ROOT/logs/run"
mkdir -p "$RUN"
if [[ ! -f "$ROOT/.env" ]]; then
  echo "缺少根目录 .env，请按 .env.example 配置。" >&2
  exit 1
fi
detect_ip() {
  ip -4 route get 1.1.1.1 2>/dev/null | awk '/src/ {for (i = 1; i <= NF; i++) if ($i == "src") print $(i + 1)}'
}
LAN_IP="${LAN_IP:-$(detect_ip)}"
if [[ -z "$LAN_IP" ]]; then
  echo "无法识别局域网地址，请用 LAN_IP=x.x.x.x 指定。" >&2
  exit 1
fi
WEB_PORT="${WEB_PORT:-3000}"
API_PORT="${API_PORT:-8000}"
URL="http://$LAN_IP:$WEB_PORT"
running() { [[ -f "$RUN/$1.pid" ]] && kill -0 "$(cat "$RUN/$1.pid")" 2>/dev/null; }
if running api || running web; then
  echo "服务已在运行：$URL；如需重启先执行 bash scripts/stop.sh。"
  exit 0
fi
if [[ ! -f "$ROOT/web/.next/BUILD_ID" || "${REBUILD:-0}" == "1" ]]; then
  echo "构建前端生产版本……"
  (cd "$ROOT/web" && NEXT_TELEMETRY_DISABLED=1 npm run build) >> "$ROOT/logs/web-build.log" 2>&1
fi
export CLASSROOM_TRUSTED_ORIGINS="$URL${CLASSROOM_TRUSTED_ORIGINS:+,$CLASSROOM_TRUSTED_ORIGINS}"
export CLASSROOM_PUBLIC_URL="${CLASSROOM_PUBLIC_URL:-$URL}"
API_PORT="$API_PORT" setsid nohup bash "$ROOT/scripts/run-api.sh" > /dev/null 2>&1 &
echo $! > "$RUN/api.pid"
WEB_HOST=0.0.0.0 WEB_PORT="$WEB_PORT" setsid nohup bash "$ROOT/scripts/run-web.sh" production > /dev/null 2>&1 &
echo $! > "$RUN/web.pid"
web_ok() { curl -fsS -o /dev/null "http://127.0.0.1:$WEB_PORT/" 2>/dev/null; }
api_ok() { curl -fsS -o /dev/null "http://127.0.0.1:$API_PORT/docs" 2>/dev/null; }
for _ in $(seq 1 60); do
  if web_ok && api_ok; then
    echo "已启动：$URL（日志见 logs/api.log 与 logs/web.log）"
    exit 0
  fi
  sleep 1
done
echo "服务在60秒内未就绪，请查看 logs/api.log 与 logs/web.log。" >&2
exit 1
