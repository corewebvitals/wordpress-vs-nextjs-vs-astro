#!/usr/bin/env bash
# Builds download/wordpress/fieldnote.zip: the Fieldnote theme as wordpress/setup.sh installs it, ready to upload in
# WordPress (Appearance > Themes > Add New > Upload). The same files and the same copy steps as setup.sh: the theme
# folder, and in assets/ the two minified stylesheets, the icon map, the two fonts (with their licences) and site.js,
# from which the theme builds assets/fieldnote.js on its first request (fn_assets).
set -euo pipefail
cd "$(dirname "$0")"
ROOT=$(cd ../.. && pwd)
OUT="$PWD/fieldnote.zip"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

cp -R "$ROOT/wordpress/theme/fieldnote" "$TMP/"
mkdir -p "$TMP/fieldnote/assets/src"
cp "$ROOT"/shared/css/min/*.css "$ROOT"/shared/icons.svg "$ROOT"/shared/fonts/inter-latin-400-700.woff2 "$ROOT"/shared/fonts/fraunces-latin-600.woff2 \
   "$ROOT"/shared/fonts/LICENSE-*.txt "$TMP/fieldnote/assets/"
cp "$ROOT/shared/site.js" "$TMP/fieldnote/assets/src/"
cp "$ROOT/LICENSE" "$TMP/fieldnote/"

rm -f "$OUT"
(cd "$TMP" && find fieldnote -name .DS_Store -delete && zip -qr -X "$OUT" fieldnote)
echo "$OUT ($(du -h "$OUT" | cut -f1))"
