#!/usr/bin/env bash
# Puts 127.0.0.1:8100 behind Cloudflare with a Cloudflare Tunnel: the Mac connects out, Cloudflare serves the public
# hostname (HTTP/3, HTTP/2 prioritisation, full pages from the edge cache by a cache rule on the zone).
# One-time setup (needs a Cloudflare login, `cloudflared tunnel login`, picking the zone):
#   cloudflared tunnel create fieldnote
#   cloudflared tunnel route dns fieldnote fieldnote.example.com
#   ~/.cloudflared/fieldnote.yml:
#     tunnel: <tunnel id>
#     credentials-file: ~/.cloudflared/<tunnel id>.json
#     ingress:
#       - hostname: fieldnote.example.com
#         service: http://127.0.0.1:8100
#       - service: http_status:404
# Then:
#   bin/tunnel.sh       start
#   bin/tunnel.sh off   stop
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
RUN="$ROOT/server/run"; LOGS="$ROOT/server/logs"; mkdir -p "$RUN" "$LOGS"
CONFIG="${FN_TUNNEL_CONFIG:-$HOME/.cloudflared/fieldnote.yml}"
[ -f "$RUN/cloudflared.pid" ] && kill "$(cat "$RUN/cloudflared.pid")" 2>/dev/null && rm -f "$RUN/cloudflared.pid"
[ "${1:-}" = "off" ] && { echo "tunnel stopped"; exit 0; }
nohup cloudflared tunnel --config "$CONFIG" --no-autoupdate run </dev/null > "$LOGS/cloudflared.log" 2>&1 &
echo $! > "$RUN/cloudflared.pid"
for i in $(seq 1 30); do grep -q "Registered tunnel connection" "$LOGS/cloudflared.log" && break; sleep 0.5; done
grep -c "Registered tunnel connection" "$LOGS/cloudflared.log" | xargs echo "tunnel connections:"
