// W6 verification: renders, contrast on real pixels (text hidden), rail
// overlap, keyboard, scroll, Home, overflow, console, reduced-motion, no-JS.
// Usage: node proof/w6/verify.mjs <siteDir> <outDir> [stage,...]
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createServer } from "node:http";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const SITE = process.argv[2], OUT = process.argv[3];
const ONLY = (process.argv[4] || "").split(",").filter(Boolean);
mkdirSync(OUT, { recursive: true });
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(SITE, p); if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o));
const BASE = "http://127.0.0.1:" + srv.address().port;
const ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const R = {};
const want = (s) => { if (Object.keys(R).length) writeFileSync(join(OUT, "verify.json"), JSON.stringify(R, null, 1)); return !ONLY.length || ONLY.includes(s); };
const browser = await chromium.launch({ args: ARGS, executablePath: CHROME });
const H = { 360: 780, 390: 844, 768: 1024, 1024: 768, 1280: 800, 1920: 1080 };

async function open(w, o = {}) {
  const mobile = w < 768;
  const ctx = await browser.newContext({ viewport: { width: w, height: H[w] }, deviceScaleFactor: o.dpr || (mobile ? 2 : 1), isMobile: mobile, hasTouch: mobile, reducedMotion: o.reduced ? "reduce" : "no-preference", javaScriptEnabled: !o.nojs });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => errors.push("pageerror " + e.message.slice(0, 160)));
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url().replace(BASE, "")); });
  await page.goto(BASE + "/index.html", { waitUntil: "load" });
  await page.waitForTimeout(600);
  return { ctx, page, errors, mobile };
}
const settle = (page, ms = 700) => page.waitForTimeout(ms);
// Start the world the way a visitor does (first wheel), then wait for it.
async function wake(page) { await page.mouse.move(100, 100); await page.mouse.wheel(0, 1); await page.waitForTimeout(2500); }

// Contrast on real pixels: hide the text, screenshot, read the pixels under
// each text line's own client rects, report the worst (brightest) pixel.
const CONTRAST_SEL = {
  hero: ".glass-eyebrow, .glass-eyebrow span, .glass-title, .glass-body, .glass-cta .btn",
  station: ".station-kicker, .station h2, .station-tagline, .station-link, .station-detail > summary",
  street: ".street h2, .street .section-head p, .street h3, .street .vertical-card p, .street blockquote, .street cite, .street .spotlight-quote p, .street .amount, .street p.desc, .street .section-note",
  finale: ".finale .station-kicker, .finale h2, .lit-name, .finale-lede, .finale .split-panel h3, .finale .split-panel p, .finale .btn",
};
async function contrast(page, sel, tag) {
  await page.addStyleTag({ content: `.__hide, .__hide * { color: transparent !important; -webkit-text-stroke-color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important; } .__hide svg { opacity: 0 !important; }` });
  const els = await page.evaluate((sel) => {
    const out = [];
    document.querySelectorAll(sel).forEach((el, i) => {
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none" || +cs.opacity === 0) return;
      const rects = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n; while ((n = walker.nextNode())) {
        if (!n.textContent.trim()) continue;
        // only text owned by this element (not nested matched children)
        if (n.parentElement !== el && n.parentElement.closest(sel) !== el) continue;
        const r = document.createRange(); r.selectNodeContents(n);
        for (const q of r.getClientRects()) if (q.width > 2 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth) rects.push([q.left, q.top, q.width, q.height]);
      }
      const chrome = [...document.querySelectorAll(".site-header, .rail")].map((c) => c.getBoundingClientRect());
      const free = rects.filter(([x, y, w, h]) => !chrome.some((c) => x < c.right && x + w > c.left && y < c.bottom && y + h > c.top));
      rects.length = 0; rects.push(...free);
      if (!rects.length) return;
      el.dataset.ck = i;
      out.push({ i, sel: el.tagName.toLowerCase() + "." + [...el.classList].join("."), text: el.textContent.trim().slice(0, 40), color: getComputedStyle(n ? el : el).color, rects, fs: parseFloat(cs.fontSize), fw: +cs.fontWeight });
    });
    return out;
  }, sel);
  if (!els.length) return [];
  await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => e.classList.add("__hide")), sel);
  await page.waitForTimeout(150);
  const shot = await page.screenshot({ type: "png" });
  await page.evaluate((sel) => document.querySelectorAll(sel).forEach((e) => e.classList.remove("__hide")), sel);
  const res = await page.evaluate(async ({ b64, els }) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    const k = img.width / innerWidth;
    const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const L = (r, gg, b) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b);
    return els.map((e) => {
      const m = e.color.match(/[\d.]+/g).map(Number); const Lt = L(m[0], m[1], m[2]);
      const lums = [];
      for (const [x, y, w, h] of e.rects) {
        const X = Math.max(0, Math.round(x * k)), Y = Math.max(0, Math.round(y * k)), W = Math.min(c.width - X, Math.round(w * k)), Hh = Math.min(c.height - Y, Math.round(h * k));
        if (W <= 0 || Hh <= 0) continue;
        const d = g.getImageData(X, Y, W, Hh).data;
        for (let p = 0; p < d.length; p += 4) lums.push(L(d[p], d[p + 1], d[p + 2]));
      }
      if (!lums.length) return null;
      lums.sort((a, b) => a - b);
      const cr = (Lb) => { const hi = Math.max(Lt, Lb), lo = Math.min(Lt, Lb); return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
      return { el: e.sel, text: e.text, fs: e.fs, worst: cr(lums[lums.length - 1]), p95: cr(lums[Math.floor(lums.length * 0.95)]), median: cr(lums[Math.floor(lums.length / 2)]) };
    }).filter(Boolean);
  }, { b64: shot.toString("base64"), els });
  return res.map((r) => ({ tag, ...r }));
}

async function scrollToEl(page, sel, block = "start") {
  await page.evaluate(({ sel, block }) => { const e = document.querySelector(sel); const y = e.getBoundingClientRect().top + scrollY; window.scrollTo({ top: block === "start" ? y : y - innerHeight * 0.1, behavior: "instant" }); }, { sel, block });
  await settle(page, 900);
}

// 1. Renders + contrast (live tier and still tier) at 390 and 1280, renders at all widths.
if (want("contrast")) {
  R.contrast = [];
  for (const w of [390, 1280]) {
    for (const tier of ["live", "still"]) {
      const { ctx, page, errors } = await open(w, { dpr: 1, reduced: tier === "still" });
      await page.screenshot({ path: join(OUT, `hero-${w}-${tier}.png`) });
      R.contrast.push(...await contrast(page, CONTRAST_SEL.hero, `hero ${w} ${tier}`));
      if (tier === "live") await wake(page);
      for (const id of ["smart-automation", "authority-builder", "financial-clarity-system", "growth-mentorship"]) {
        await scrollToEl(page, "#" + id);
        if (tier === "live") await settle(page, 1200);
        await page.screenshot({ path: join(OUT, `station-${id}-${w}-${tier}.png`) });
        R.contrast.push(...await contrast(page, CONTRAST_SEL.station, `station ${id} ${w} ${tier}`));
      }
      for (const id of ["#who-we-help", ".trust-spotlight", "#pricing"]) {
        await scrollToEl(page, id, "near");
        await page.screenshot({ path: join(OUT, `street-${id.replace(/\W/g, "")}-${w}-${tier}.png`) });
        R.contrast.push(...await contrast(page, CONTRAST_SEL.street, `street ${id} ${w} ${tier}`));
      }
      await scrollToEl(page, "#contact"); await settle(page, 1800);
      await page.screenshot({ path: join(OUT, `finale-${w}-${tier}.png`) });
      R.contrast.push(...await contrast(page, CONTRAST_SEL.finale, `finale ${w} ${tier}`));
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await settle(page, 900);
      await page.screenshot({ path: join(OUT, `bottom-${w}-${tier}.png`) });
      (R.consoleContrastRuns ||= {})[`${w}-${tier}`] = errors;
      await ctx.close();
    }
  }
  const below = R.contrast.filter((c) => c.worst < 4.5);
  R.contrastSummary = { measured: R.contrast.length, worstBelow45: below.length, min: Math.min(...R.contrast.map((c) => c.worst)), belowList: below.slice(0, 40).map((c) => `${c.tag} | ${c.el} | ${c.text} | worst ${c.worst} p95 ${c.p95} fs ${c.fs}`) };
  writeFileSync(join(OUT, "contrast.json"), JSON.stringify(R.contrast, null, 1));
}

// 2. Widths: overflow, header stays, rail geometry, console.
if (want("widths")) {
  R.widths = {};
  for (const w of [360, 390, 768, 1024, 1280, 1920]) {
    const { ctx, page, errors } = await open(w);
    await page.screenshot({ path: join(OUT, `w${w}-top.png`) });
    const heroInfo = await page.evaluate(() => {
      const b = [...document.querySelectorAll(".glass-cta .btn")].map((e) => e.getBoundingClientRect().bottom);
      const bar = document.querySelector(".rail").getBoundingClientRect();
      const title = document.querySelector(".glass-eyebrow").getBoundingClientRect();
      return { ctaBottom: Math.max(...b), vh: innerHeight, railTop: Math.round(bar.top), copyTop: Math.round(title.top) };
    });
    await wake(page);
    const H0 = await page.evaluate(() => document.documentElement.scrollHeight);
    let overflowMax = 0, headerLost = 0, railOverText = 0; const overHits = new Set();
    for (let y = 0; y < H0; y += Math.round(H[w] * 0.45)) {
      await page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y); await settle(page, 120);
      const s = await page.evaluate(() => {
        const ov = document.documentElement.scrollWidth - innerWidth;
        const hd = document.querySelector(".site-header").getBoundingClientRect();
        const lost = hd.top < -1 || hd.bottom <= 0;
        // desktop: any copy under a rail item is a fail at any scroll position
        const items = innerWidth >= 1024 ? [...document.querySelectorAll(".rail-dot, .rail-skip")].map((e) => e.getBoundingClientRect()) : [];
        const hits = [];
        if (items.length) {
          const tw = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
          let n; while ((n = tw.nextNode())) {
            if (!n.textContent.trim()) continue;
            const r = document.createRange(); r.selectNodeContents(n);
            for (const q of r.getClientRects()) for (const it of items) if (q.right > it.left && q.left < it.right && q.bottom > it.top && q.top < it.bottom) hits.push(n.textContent.trim().slice(0, 30));
          }
        }
        return { ov, lost, hits };
      });
      overflowMax = Math.max(overflowMax, s.ov); if (s.lost) headerLost++; s.hits.forEach((h) => overHits.add(h)); railOverText += s.hits.length;
    }
    await page.evaluate(() => scrollTo({ top: document.querySelector("#business-engine").offsetTop, behavior: "instant" })); await settle(page, 1200);
    await page.screenshot({ path: join(OUT, `w${w}-station3.png`) });
    R.widths[w] = { ...heroInfo, ctaInFirstScreen: heroInfo.ctaBottom <= (w < 1024 ? Math.min(heroInfo.vh, heroInfo.railTop) : heroInfo.vh), overflowMax, headerLostFrames: headerLost, railOverTextHits: railOverText, overSamples: [...overHits].slice(0, 6), errors };
    await ctx.close();
  }
}

// 3. Phone rail: each dot lands its station's heading between header and bar; footer clears bar.
if (want("rail")) {
  R.rail = {};
  for (const w of [360, 390, 768]) {
    const { ctx, page } = await open(w);
    const lands = [];
    const n = await page.locator(".rail-dot").count();
    for (let i = 0; i < n; i++) {
      await (w < 768 ? page.locator(".rail-dot").nth(i).tap() : page.locator(".rail-dot").nth(i).click()); await settle(page, 1500);
      lands.push(await page.evaluate((i) => {
        const id = document.querySelectorAll(".rail-dot")[i].getAttribute("href");
        const s = document.querySelector(id); const bar = document.querySelector(".rail").getBoundingClientRect(); const hd = document.querySelector(".site-header").getBoundingClientRect();
        const h2 = s.querySelector("h2").getBoundingClientRect(); const link = s.querySelector(".station-link").getBoundingClientRect();
        return { id, h2Clear: h2.top >= hd.bottom - 1 && h2.bottom <= bar.top + 1, linkClear: link.top >= hd.bottom - 1 && link.bottom <= bar.top + 1, current: document.querySelectorAll(".rail-dot")[i].getAttribute("aria-current") };
      }, i));
    }
    await (w < 768 ? page.locator(".rail-skip").tap() : page.locator(".rail-skip").click()); await settle(page, 1800);
    const skip = await page.evaluate(() => { const h = document.querySelector("#finale-title").getBoundingClientRect(); const bar = document.querySelector(".rail").getBoundingClientRect(); return { finaleTitleVisible: h.top >= 0 && h.bottom <= bar.top }; });
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await settle(page, 600);
    const foot = await page.evaluate(() => { const last = document.querySelector(".footer-bottom").getBoundingClientRect(); const bar = document.querySelector(".rail").getBoundingClientRect(); return { footerBottomAboveBar: last.bottom <= bar.top + 1, barH: Math.round(bar.height), targets: [...document.querySelectorAll(".rail a")].map((a) => { const r = a.getBoundingClientRect(); return Math.round(Math.min(r.width, r.height)); }) }; });
    await page.screenshot({ path: join(OUT, `rail-${w}-bottom.png`) });
    R.rail[w] = { lands, skip, ...foot };
    await ctx.close();
  }
}

// 4. Keyboard, scroll, Home.
if (want("input")) {
  R.input = {};
  for (const w of [390, 1280]) {
    const { ctx, page, errors, mobile } = await open(w);
    await wake(page); await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await settle(page, 400);
    const total = await page.evaluate(() => [...document.querySelectorAll("a[href], button, summary")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden"; }).length);
    await page.evaluate(() => [...document.querySelectorAll("a[href], button, summary")].forEach((e, i) => (e.dataset.kid = i)));
    const seen = new Set(); let noRing = 0, rail = 0; const noRingList = [];
    for (let i = 0; i < 200; i++) {
      await page.keyboard.press("Tab");
      const f = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const cs = getComputedStyle(e); const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none"; const r = e.getBoundingClientRect(); return { k: e.dataset.kid + " " + e.outerHTML.slice(0, 60), ring, rail: !!e.closest(".rail"), inView: r.bottom > 0 && r.top < innerHeight }; });
      if (!f) { if (seen.size) break; continue; } if (seen.has(f.k)) break; seen.add(f.k);
      if (!f.ring) { noRing++; noRingList.push(f.k); } if (f.rail) rail++;
    }
    // scroll top to bottom by wheel (desktop) or touch (phone)
    const cdp = await ctx.newCDPSession(page);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" })); await settle(page, 300);
    let prev = 0, stuck = 0, steps = 0;
    while (prev < max - 2 && steps < 400) {
      if (mobile) await cdp.send("Input.synthesizeScrollGesture", { x: w / 2, y: 500, yDistance: -350, speed: 2000, gestureSourceType: "touch", preventFling: true });
      else { await page.mouse.move(w / 2, 300); await page.mouse.wheel(0, 400); await page.waitForTimeout(80); }
      const y = await page.evaluate(() => scrollY); if (y <= prev) stuck++; prev = y; steps++;
      if (stuck > 8) break;
    }
    await page.keyboard.press("Home");
    const homeCurve = []; for (let t = 0; t < 8; t++) { await settle(page, 500); homeCurve.push(await page.evaluate(() => Math.round(scrollY))); }
    const home = homeCurve[homeCurve.length - 1];
    await page.keyboard.press("End"); await settle(page, 2500);
    const end = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight]);
    await page.keyboard.press("Home"); await settle(page, 2500);
    const home2 = await page.evaluate(() => scrollY);
    R.input[w] = { focusables: total, reached: seen.size, railItems: rail, noRing, noRingList: noRingList.slice(0, 5), scroll: { steps, stuck, reachedBottom: prev >= max - 2 }, homeY: home, homeCurve, endY: end, homeAfterEnd: home2, errors };
    await ctx.close();
  }
}

// 5. Reduced motion and no-JS: every link and all copy present.
if (want("fallback")) {
  R.fallback = {};
  for (const w of [390, 1280]) {
    for (const mode of ["reduced", "nojs"]) {
      const { ctx, page, errors } = await open(w, { dpr: 1, reduced: mode === "reduced", nojs: mode === "nojs" });
      await page.screenshot({ path: join(OUT, `${mode}-${w}-full.png`), fullPage: true });
      // no-JS: count with a script injected after capture is impossible, so count server-side below
      if (mode === "reduced") {
        R.fallback[`${w}-${mode}`] = await page.evaluate(() => ({ links: [...document.querySelectorAll("main a[href]")].filter((a) => a.offsetParent !== null).length, detailsOpen: document.querySelectorAll(".station-detail[open]").length, litOff: document.querySelectorAll(".lit-row.is-armed").length, world: document.documentElement.className, errors: 0 }));
        R.fallback[`${w}-${mode}`].errors = errors;
      } else R.fallback[`${w}-${mode}`] = { errors };
      await ctx.close();
    }
  }
  R.fallback.linksInMainSource = (readFileSync(join(SITE, "index.html"), "utf8").split("<main>")[1].split("</main>")[0].match(/<a [^>]*href=/g) || []).length;
}

writeFileSync(join(OUT, "verify.json"), JSON.stringify(R, null, 1));
await browser.close(); srv.close();
console.log("done");
