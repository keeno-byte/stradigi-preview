#!/bin/sh
# Integrated site (wi2) + this branch's world files and w7's assets -> proof/w8/tmp-site.
# Never touches wi2 itself.
W="$(cd "$(dirname "$0")/../.." && pwd)"
D="$W/proof/w8/tmp-site"
mkdir -p "$D"
rsync -a --exclude .git --exclude node_modules --exclude proof --exclude tools/blender "$HOME/stradigi-wt-web-wi2/" "$D/"
cp "$W"/js/world.js "$W"/js/world-*.js "$D"/js/
cp "$W"/css/world.css "$D"/css/
rsync -a "$W"/assets/3d/ "$D"/assets/3d/
cp "$W"/assets/img/shop-* "$D"/assets/img/
cp "$W"/tools/world-test.html "$D"/tools/
