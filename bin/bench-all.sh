#!/usr/bin/env bash
# Every measurement, one after the other (never two at once: they would share the CPU).
#   bin/bench-all.sh https://your-host [runs]
set -uo pipefail
cd "$(dirname "$0")/.."
U=${1:?usage: bin/bench-all.sh https://your-host [runs]}
N=${2:-25}
mkdir -p bench/raw proof
# one slow line shared by a page and its prerenders, as on a phone (LINE=devtools for Chrome's per-page throttling)
node bench/throttle-proxy.mjs 8899 > bench/raw/throttle-proxy.log 2>&1 &
PROXY_PID=$!
trap 'kill $PROXY_PID 2>/dev/null' EXIT
sleep 1
node bench/screenshots.mjs "$U" > bench/raw/screenshots.log 2>&1          # also warms every cache
node bench/navigation.mjs "$U" "$N" > bench/raw/navigation.log 2>&1
node bench/real-chrome.mjs "$U" "$N" > bench/raw/real-chrome.log 2>&1
node bench/interactions.mjs "$U" 10 > bench/raw/interactions.log 2>&1
bench/lighthouse.sh "$U" 5 > bench/raw/lighthouse.log 2>&1
node bench/real-chrome.mjs "$U" --trace > bench/raw/traces.log 2>&1
node bench/real-chrome.mjs "$U" --trace-load > bench/raw/traces-load.log 2>&1
bench/ttfb.sh "${U#https://}" > bench/raw/ttfb.log 2>&1
echo done
