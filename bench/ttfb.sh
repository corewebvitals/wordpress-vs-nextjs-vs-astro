#!/usr/bin/env bash
# Server time per build, measured on the machine itself (no network): 200 requests per URL, median and p95
# of time to first byte. WordPress twice: from the plugin's page cache, and with the plugin bypassed
# (cookie cwv_no_plugin_for_you), which is WordPress building the page with PHP for every visit.
#   bench/ttfb.sh public-host:port
set -uo pipefail
export LC_ALL=C   # curl and awk write decimals with a point, whatever the system language
HOST=$1; N=${N:-200}
row() {
  local name=$1 path=$2; shift 2
  for i in $(seq 1 "$N"); do
    curl -s -o /dev/null -H "Host: $HOST" -H 'Accept-Encoding: gzip' "$@" -w '%{time_starttransfer}\n' "http://127.0.0.1:8100$path"
  done | sort -n | awk -v n="$name" '{a[NR]=$1} END {printf "%-28s median %6.1f ms   p95 %6.1f ms\n", n, a[int(NR/2)+1]*1000, a[int(NR*0.95)]*1000}'
}
for page in "" articles/ pace-the-climb/; do
  echo "== /${page}"
  row "wordpress (page cache)" "/wordpress/$page"
  row "wordpress (no plugin)" "/wordpress/$page" -H 'Cookie: cwv_no_plugin_for_you=1'
  row "nextjs (prerendered, ISR)" "/nextjs/$page"
  row "astro (static file)" "/astro/$page"
done
