#!/usr/bin/env bash
# Builds the folder Render serves. Only the website goes in: pages and assets.
# Server code (supabase/), the Android project, CI files and this script stay private.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf public
mkdir public
cp ./*.html public/
cp -r assets public/assets
# Render keeps files from older deploys, when the whole repo was served. Overwrite those paths
# with empty files so old server code and project files can no longer be downloaded.
git ls-files supabase android .github 2>/dev/null | while read -r f; do mkdir -p "public/$(dirname "$f")"; : > "public/$f"; done
printf 'User-agent: *\nDisallow: /admin.html\n' > public/robots.txt
echo "public/ ready: $(find public -type f | wc -l) files"
