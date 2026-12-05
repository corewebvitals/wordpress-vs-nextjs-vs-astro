#!/usr/bin/env bash
# Lighthouse in a visible Chrome window (mobile, its default simulated slow 4G and 4x slower CPU) on every page type of every
# build, RUNS times each, builds in random order per round. Raw reports in bench/raw/lh/.
#   bench/lighthouse.sh https://your-host [runs]
set -uo pipefail
cd "$(dirname "$0")/.."
BASE=$1; RUNS=${2:-5}
mkdir -p bench/raw/lh
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for i in $(seq 1 "$RUNS"); do
  for page in home archive article; do
    case $page in home) path="";; archive) path="articles/";; article) path="pace-the-climb/";; esac
    for b in $(printf 'wordpress\nnextjs\nastro\n' | sort -R); do
      npx lighthouse "$BASE/$b/$path" --quiet --only-categories=performance --output=json --output=html \
        --output-path="bench/raw/lh/$b-$page-$i" >/dev/null 2>&1 \
        && echo "ok $b $page $i" || echo "FAIL $b $page $i"
    done
  done
done
node bench/summarize-lighthouse.mjs
