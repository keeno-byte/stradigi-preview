// w15: the no-half-states proof. usage: node rest.mjs <siteDir> <outDir> [framesDir] [tag]
// 48 seeded random resting positions per width inside the flight (instant
// scrollTo, 300 ms wait), read window.__flight's drawn frames, the hero and
// the words' opacities; 12 stills per width; then every dwell stop (start,
// middle, end of each of the six dwells) with the words hidden for contrast.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname } from "node:path";
const require = createRequire("/Users/keenoarrington/authority-builder-engine/package.json");
const { chromium } = require("playwright");
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [SITE, OUT, FRAMES = "", TAG = "w14"] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".ico": "image/x-icon" };
const srv = createServer((q, r) => { const u = decodeURIComponent(q.url.split("?")[0]); let p = FRAMES && u.startsWith("/assets/frames/") ? join(FRAMES, u.slice(15)) : join(SITE, u); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html"); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(p)] || "application/octet-stream" }); r.end(readFileSync(p)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${srv.address().port}`;
let seed = 20261223; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const res = { tag: TAG, rest: {}, contrast: {} };
const state = (page) => page.evaluate(() => { const F = window.__flight, f = document.querySelector(".flight"); return { drawn: F.drawn.slice(), goal: F.goal, cur: F.frame(), resting: F.resting(), hero: parseFloat(f.style.getPropertyValue("--hero-o")), copy: [...f.querySelectorAll(".station")].map((a) => +(a.style.getPropertyValue("--copy-o") || 0)), scrim: +(f.style.getPropertyValue("--scrim-o") || 0) }; });
for (const w of [390, 1280]) {
  const mobile = w < 500; const errors = [];
  const b = await chromium.launch({ executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width: w, height: mobile ? 844 : 800 }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); }); page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url()); });
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
  await page.mouse.wheel(0, 40); await page.waitForFunction(() => window.__flight && window.__flight.last() > 0 && window.__flight.spans().length === 6, null, { timeout: 15000 });
  const geo = await page.evaluate(() => { const f = document.querySelector(".flight"); const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60; return { top: f.getBoundingClientRect().top + scrollY - hh, end: window.__flight.yAt(window.__flight.last()), last: window.__flight.last(), spans: window.__flight.spans() }; });
  const go = (y) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(y));
  const out = []; let bad = 0;
  for (let k = 0; k < 48; k++) {
    const r = rnd(); await go(geo.top + r * geo.end); await page.waitForTimeout(300);
    const s = await state(page);
    const whole = (x) => x === 0 || x === 1;
    s.ok = s.drawn.length === 1 && Number.isInteger(s.cur) && s.cur === s.goal && whole(s.hero) && s.copy.every(whole);
    s.near = s.drawn.length === 1 && Math.abs(s.drawn[0] - Math.max(0, s.goal)) <= 1;
    if (!s.ok) bad++;
    if (k % 4 === 0) { const nn = String(k).padStart(2, "0"); s.still = `rest-${TAG}-${w}-${nn}-f${s.drawn[0]}.jpg`; await page.screenshot({ path: join(OUT, s.still), type: "jpeg", quality: 72 }); }
    out.push({ r: +r.toFixed(4), ...s });
  }
  res.rest[w] = { last: geo.last, positions: 48, oneFrame: out.filter((s) => s.drawn.length === 1).length, settled: out.filter((s) => s.ok).length, drawnWithin1OfGoal: out.filter((s) => s.near).length, bad, errors, samples: out };
  // Contrast: each dwell's first, middle and last frame, words hidden for the background shot.
  if (TAG === "w14") {
    const cpage = await (await b.newContext({ viewport: { width: w, height: mobile ? 844 : 800 }, deviceScaleFactor: 1 })).newPage();
    await cpage.goto(BASE + "/index.html", { waitUntil: "load" }); await cpage.waitForTimeout(600); await cpage.mouse.wheel(0, 40);
    await cpage.waitForFunction(() => window.__flight && window.__flight.spans().length === 6, null, { timeout: 15000 });
    const boxes = []; let n = 0;
    for (let k = 0; k < 6; k++) { const [a, z] = geo.spans[k]; for (const F of [a, Math.round((a + z) / 2), z]) { n++;
      const y = await cpage.evaluate((F) => window.__flight.yAt(F), F); await cpage.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(geo.top + y)); await cpage.waitForTimeout(700);
      const bx = await cpage.evaluate((k) => { const a = document.querySelectorAll(".flight .station")[k]; const els = [...a.querySelectorAll(".station-num, h2 a, .station-tagline, summary")]; const r = els.map((e) => { const q = e.getBoundingClientRect(); return { sel: e.className || e.tagName, x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), c: getComputedStyle(e).color }; }); document.querySelectorAll(".flight .station-copy").forEach((c) => c.style.visibility = "hidden"); return { o: getComputedStyle(a.querySelector(".station-copy")).opacity, f: window.__flight.drawn[0], r }; }, k);
      await cpage.screenshot({ path: join(OUT, `bg-${w}-${n}.png`) }); await cpage.evaluate(() => document.querySelectorAll(".flight .station-copy").forEach((c) => c.style.visibility = ""));
      boxes.push(bx); } }
    res.contrast[w] = boxes; await cpage.close();
  }
  await b.close(); writeFileSync(join(OUT, `rest-${TAG}.json`), JSON.stringify(res, null, 1));
  if (TAG === "w14") writeFileSync(join(OUT, "checks.json"), JSON.stringify({ contrast: res.contrast }, null, 1));
}
for (const w of [390, 1280]) { const r = res.rest[w]; console.log(TAG, w, "last", r.last, "oneFrame", r.oneFrame, "settled", r.settled, "near", r.drawnWithin1OfGoal, "errors", r.errors.length); }
if (TAG === "w14") for (const w of [390, 1280]) console.log("contrast", w, res.contrast[w].map((b) => b.o + "@" + b.f).join(" "));
srv.close();
