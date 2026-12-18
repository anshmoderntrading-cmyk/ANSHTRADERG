#!/usr/bin/env bash
# Builds the folder Render serves. Only the website goes in: pages and assets.
# Server code (supabase/), the Android project, CI files and this script stay private.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf public
mkdir public
cp ./*.html public/
cp -r assets public/assets
printf 'User-agent: *\nDisallow: /admin.html\n' > public/robots.txt
echo "public/ ready: $(find public -type f | wc -l) files"
