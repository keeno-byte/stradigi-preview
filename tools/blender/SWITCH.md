# Switching the hero to the opening film

The label wiring (`js/opening-labels.js`, `css/opening.css`, the empty `<ul class="opening-labels" hidden>` in
the hero, and the `ss:paint` event in `js/scroll-scrub.js`) is already live and inert. The hero keeps playing
`assets/frames/hero` until this one commit lands. Nothing else needs to change.

## Before the flip

All three must exist, from the `full desktop` and `full phone` runs in `README.md`:

```sh
ls assets/frames/opening/f_180.jpg assets/frames/opening-mobile/f_090.jpg assets/frames/opening-anchors.json
node -e 'const a=require("./assets/frames/opening-anchors.json");for(let i=1;i<=6;i++){if(a.desktop["piece"+i].length!==180||a.phone["piece"+i].length!==90)throw "piece"+i}console.log("anchors ok")'
```

Frame counts stay 180 desktop / 90 phone, so `data-frame-count`, `data-frame-count-mobile` and `data-travel`
do not change.

## The flip (one commit, `index.html` hero only)

There are no preload hints for the hero frames today; the poster `<picture>` and the canvas are the only references.

```sh
sed -i '' \
  -e 's|srcset="assets/frames/hero-mobile/f_001.jpg"|srcset="assets/frames/opening-mobile/f_001.jpg"|' \
  -e 's|class="ss-poster" src="assets/frames/hero/f_001.jpg"|class="ss-poster" src="assets/frames/opening/f_001.jpg"|' \
  -e 's|data-frames-desktop="assets/frames/hero"|data-frames-desktop="assets/frames/opening" data-anchors="assets/frames/opening-anchors.json"|' \
  -e 's|data-frames-mobile="assets/frames/hero-mobile"|data-frames-mobile="assets/frames/opening-mobile"|' \
  index.html
grep -c 'assets/frames/opening' index.html   # expect 4
grep -c 'assets/frames/hero' index.html      # expect 0
git add index.html assets/frames/opening assets/frames/opening-mobile assets/frames/opening-anchors.json
git commit -m "Hero plays the opening film with live system labels"
```

Resulting hero markup:

```html
<source media="(max-width: 767px)" srcset="assets/frames/opening-mobile/f_001.jpg" />
<img class="ss-poster" src="assets/frames/opening/f_001.jpg" alt="" />
<canvas class="ss-canvas"
        data-frames-desktop="assets/frames/opening" data-anchors="assets/frames/opening-anchors.json"
        data-frames-mobile="assets/frames/opening-mobile"
        ...
```

Setting `data-anchors` is what turns the labels on. Once they load, the hero section gets `has-opening-labels`,
which hides the `.ss-tags` row so the six names are not printed twice in the same beat.

## Revert

```sh
git revert --no-edit <flip-commit>
```

That restores the old frame paths and removes `data-anchors`, which puts the labels back to inert. The opening
frames stay on disk; only the markup goes back.
