#!/bin/sh
# Rebuild the link-preview images (1200x630 PNG) from the SVGs in this folder. macOS only:
# Quick Look renders the SVG, sips crops it. Run from the repository root: sh site/assets/og/build.sh
set -e
cd "$(dirname "$0")"
tmp=$(mktemp -d)
for n in hi en; do
  sed 's/width="1200" height="630" viewBox="0 0 1200 630"/width="750" height="750" viewBox="0 -285 1200 1200"/' "og-$n.svg" > "$tmp/og-$n.svg"
  qlmanage -t -s 1200 -o "$tmp" "$tmp/og-$n.svg" >/dev/null 2>&1
  sips --cropToHeightWidth 630 1200 "$tmp/og-$n.svg.png" --out "../og-$n.png" >/dev/null
done
rm -r "$tmp"
