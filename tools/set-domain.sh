#!/bin/sh
# usage: tools/set-domain.sh https://stradigi.io   (run at launch, from the site root)
# Points the Open Graph image at the final domain. The sitemap already uses https://stradigi.io.
# robots.txt and the noindex meta stay as they are until Keeno says go-live: remove them in the launch step.
set -e
NEW="${1:?give the final origin, e.g. https://stradigi.io}"
OLD="https://keeno-byte.github.io/stradigi-preview"
for f in *.html systems/*.html blog/*.html; do
  sed -i.bak "s#${OLD}/#${NEW}/#g" "$f" && rm -f "$f.bak"
done
echo "og:image now $(grep -h -o 'og:image" content="[^"]*' index.html | head -1)"
