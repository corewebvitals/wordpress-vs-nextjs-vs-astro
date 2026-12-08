#!/usr/bin/env bash
# Starts everything on 127.0.0.1:8100: php-fpm (WordPress) and its cron, next start (Next.js), Astro's search service and Caddy
# in front.
#   bin/serve.sh        start (or restart)
#   bin/serve.sh stop
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
RUN=$ROOT/server/run; LOGS=$ROOT/server/logs
mkdir -p "$RUN" "$LOGS"
FPM=$(command -v php-fpm || echo /opt/homebrew/sbin/php-fpm)

stop() {
  [ -f "$RUN/php-fpm.pid" ] && kill "$(cat "$RUN/php-fpm.pid")" 2>/dev/null
  [ -f "$RUN/next.pid" ] && kill "$(cat "$RUN/next.pid")" 2>/dev/null
  [ -f "$RUN/astro-search.pid" ] && kill "$(cat "$RUN/astro-search.pid")" 2>/dev/null
  [ -f "$RUN/wp-cron.pid" ] && kill "$(cat "$RUN/wp-cron.pid")" 2>/dev/null
  caddy stop --address 127.0.0.1:2119 >/dev/null 2>&1
  pkill -f "next-server.*$ROOT/nextjs" 2>/dev/null
  lsof -ti tcp:3101 -sTCP:LISTEN | xargs kill 2>/dev/null # next-server's process title has no path
  sleep 1
}
stop
[ "${1:-}" = "stop" ] && { echo stopped; exit 0; }

sed "s#__ROOT__#$ROOT#g" "$ROOT/server/php-fpm.conf" > "$ROOT/server/php-fpm.local.conf"
"$FPM" -y "$ROOT/server/php-fpm.local.conf" </dev/null >/dev/null 2>&1

# WordPress cron once a minute from here, as a host's system cron does (DISABLE_WP_CRON in wp-config.php): otherwise
# the first uncached request after an event is due opens a loopback request to wp-cron.php and waits for it.
(cd "$ROOT/wordpress/site" && nohup bash -c 'while :; do php wp-cron.php >/dev/null 2>&1; sleep 60; done' </dev/null >/dev/null 2>&1 & echo $! > "$RUN/wp-cron.pid")

(cd "$ROOT/nextjs" && nohup npm run start </dev/null > "$LOGS/next.log" 2>&1 & echo $! > "$RUN/next.pid")

# Astro: the static pages are files (Caddy); its server renders /astro/search/ and /astro/api/search (Node adapter)
(cd "$ROOT/astro" && HOST=127.0.0.1 PORT=3103 nohup node dist/server/entry.mjs </dev/null > "$LOGS/astro-server.log" 2>&1 & echo $! > "$RUN/astro-search.pid")

FN_ROOT=$ROOT nohup caddy run --config "$ROOT/server/Caddyfile" --adapter caddyfile </dev/null > "$LOGS/caddy.log" 2>&1 &
sleep 3
for p in /wordpress/ /nextjs/ /astro/; do
  printf '%-12s %s\n' "$p" "$(curl -s -o /dev/null -w '%{http_code} %{time_total}s' "http://127.0.0.1:8100$p")"
done
