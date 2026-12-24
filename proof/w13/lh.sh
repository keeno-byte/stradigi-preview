#!/bin/zsh
# Lighthouse phone + desktop on the worktree, served locally. Result: proof/w13/lh-*.json, lh.log, lh.done
WT=/Users/keenoarrington/stradigi-wt-web-w13; O=$WT/proof/w13
LH=/Users/keenoarrington/.npm/_npx/0f94ee7615faf582/node_modules/lighthouse/cli/index.js
CHROME="/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"
cd $WT && python3 -m http.server 8813 --bind 127.0.0.1 >/dev/null 2>&1 & SP=$!
sleep 1
node $LH http://127.0.0.1:8813/index.html --quiet --only-categories=performance --chrome-path="$CHROME" --chrome-flags="--headless=new" --output=json --output-path=$O/lh-phone.json > $O/lh.log 2>&1
node $LH http://127.0.0.1:8813/index.html --quiet --preset=desktop --only-categories=performance --chrome-path="$CHROME" --chrome-flags="--headless=new" --output=json --output-path=$O/lh-desktop.json >> $O/lh.log 2>&1
kill $SP
for f in phone desktop; do python3 -c "import json,sys;d=json.load(open(sys.argv[1]));a=d['audits'];print(sys.argv[2],'score',round(d['categories']['performance']['score']*100),'CLS',a['cumulative-layout-shift']['numericValue'],'LCP',round(a['largest-contentful-paint']['numericValue']),'TBT',round(a['total-blocking-time']['numericValue']))" $O/lh-$f.json $f >> $O/lh.log 2>&1; done
touch $O/lh.done
