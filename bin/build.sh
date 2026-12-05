#!/usr/bin/env bash
# Builds everything from the content in content/: articles.json, Next.js, Astro, and (re)installs WordPress.
#   FN_PUBLIC_URL=https://your-host bin/build.sh
set -euo pipefail
cd "$(dirname "$0")/.."
: "${FN_PUBLIC_URL:?set FN_PUBLIC_URL, the address the sites are served on}"
npm install --silent
npm run content
(cd nextjs && npm install --silent && npm run build)
(cd astro && npm install --silent && npm run build)
wordpress/setup.sh
