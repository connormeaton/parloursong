#!/bin/bash
# Copies the app into the website repo as /parloursong (eatonconnor.com/parloursong/).
# Review with `git status` in the site repo, then commit and push to publish.
set -euo pipefail
cd "$(dirname "$0")"
SITE=~/Documents/connormeaton.github.io
OUT=$SITE/parloursong
rm -rf "$OUT" && mkdir -p "$OUT/fonts" "$OUT/icons" "$OUT/img"
cp app/assets/index.html "$OUT/"
cp app/assets/fonts/EBGaramond.ttf app/assets/fonts/EBGaramond-Italic.ttf app/assets/fonts/CinzelDecorative-Regular.ttf app/assets/fonts/PinyonScript-Regular.ttf app/assets/fonts/OFL*.txt "$OUT/fonts/"
cp app/assets/img/*.webp "$OUT/img/"
mkdir -p "$OUT/samples" && cp app/assets/samples/*.js "$OUT/samples/"
cp web/manifest.webmanifest "$OUT/"
cp web/icons/*.png "$OUT/icons/"
# New cache name each publish so phones drop old cached files
sed "s/const CACHE = \"parloursong-v1\";/const CACHE = \"parloursong-$(date +%Y%m%d%H%M%S)\";/" web/sw.js > "$OUT/sw.js"
echo "Copied to $OUT"
