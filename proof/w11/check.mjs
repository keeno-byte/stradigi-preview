// w11 round-4 station checks. usage: node check.mjs <site> <out> [only]
// only: shots,sticky,keys,touch,perf,requests (comma list). One browser at a
// time, closed after each block. Scroll scripts use behavior:"instant".
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createServer } from "node:http";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const [SITE, OUT, ONLY] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".json": "application/json", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(SITE, p); if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o)); const BASE = "http://127.0.0.1:" + srv.address().port;
const res = existsSync(join(OUT, "stations.json")) ? JSON.parse(readFileSync(join(OUT, "stations.json"), "utf8")) : {};
const save = () => writeFileSync(join(OUT, "stations.json"), JSON.stringify(res, null, 2));
const want = (k) => !ONLY || ONLY.split(",").includes(k);
const IDS = ["smart-automation", "authority-builder", "business-engine", "financial-clarity-system", "productivity-powerhouse", "growth-mentorship"];
const P = [0, 0.25, 0.5, 0.75, 1];
async function open(w, o = {}) {
  const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"], executablePath: CHROME });
  const mobile = w < 500;
  const ctx = await b.newContext({ viewport: { width: w, height: mobile ? 844 : 800 }, deviceScaleFactor: o.dpr || 1, isMobile: mobile, hasTouch: mobile, reducedMotion: "no-preference" });
  const page = await ctx.newPage(); const errors = []; const reqs = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  page.on("request", (r) => reqs.push({ t: Date.now(), u: r.url().replace(BASE, "") }));
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url().replace(BASE, "")); });
  return { b, ctx, page, errors, reqs };
}
const yAt = (page, id, p) => page.evaluate(([id, p]) => { const e = document.getElementById(id); const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60; const span = e.offsetHeight - e.querySelector(".station-stage").offsetHeight; return Math.round(e.getBoundingClientRect().top + scrollY - hh + span * p); }, [id, p]);
const go = (page, y) => page.evaluate((y) => scrollTo({ top: y, behavior: "instant" }), y);
async function settle(page) { // until this station's frames stop arriving (max 3 s)
  let last = -1; for (let i = 0; i < 15; i++) { await page.waitForTimeout(200); const n = await page.evaluate(() => (window.__stationScrub || {}).loads || 0); if (n === last && i > 2) break; last = n; }
}

// ---- stills at 5 progress points + contrast on the frame pixels behind each text block
if (want("shots")) {
  res.contrast = {}; res.textOverObject = {};
  const SEL = [".station-num", "h2 .station-name", ".station-tagline", ".station-detail > summary"];
  for (const w of [390, 1280]) {
    const { b, page, errors } = await open(w);
    await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
    await page.mouse.wheel(0, 10); await page.waitForTimeout(400);
    for (const id of IDS) for (const p of P) {
      await go(page, await yAt(page, id, p)); await settle(page);
      const tag = `${w}-${id}-${String(p * 100).padStart(3, "0")}`;
      await page.screenshot({ path: join(OUT, `st-${tag}.png`) });
      const out = {};
      for (const sel of SEL) {
        const info = await page.evaluate(([id, sel]) => { const e = document.querySelector("#" + id + " " + sel); if (!e) return null; const r = e.getBoundingClientRect(); const color = getComputedStyle(e).color; window.__c = document.createElement("style"); window.__c.textContent = `#${id} .station-copy, #${id} .station-copy * { color: transparent !important; border-color: transparent !important; background: transparent !important; text-decoration-color: transparent !important; }`; document.head.appendChild(window.__c); return { x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(innerWidth - Math.max(0, r.left), r.width), h: Math.min(innerHeight - Math.max(0, r.top), r.height), color }; }, [id, sel]);
        if (!info || info.w < 2 || info.h < 2) { await page.evaluate(() => window.__c && window.__c.remove()); continue; }
        await page.waitForTimeout(60);
        const buf = await page.screenshot({ clip: { x: info.x, y: info.y, width: info.w, height: info.h } });
        await page.evaluate(() => window.__c.remove());
        out[sel] = await page.evaluate(async ({ b64, color }) => {
          const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
          const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
          const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
          const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
          const ls = []; for (let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2])); ls.sort((a, b) => a - b);
          const m = color.match(/[\d.]+/g).map(Number); const Lt = L(m[0], m[1], m[2]);
          const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          return Math.round(cr(Lt, ls[Math.floor(ls.length * 0.98)]) * 100) / 100;
        }, { b64: buf.toString("base64"), color: info.color });
      }
      res.contrast[tag] = out;
      // text block inside the clear zone? laptop: copy right edge <= 40 % of width; phone: copy top >= 62 % of the stage
      res.textOverObject[tag] = await page.evaluate((id) => { const s = document.getElementById(id); const st = s.querySelector(".station-stage").getBoundingClientRect(); const c = s.querySelector(".station-copy").getBoundingClientRect(); const tall = matchMedia("(max-aspect-ratio: 5/8)").matches; return tall ? { copyTop: Math.round(c.top - st.top), limit: Math.round(st.height * 0.62), ok: c.top - st.top >= st.height * 0.62 - 1 } : { copyRight: Math.round(c.right), limit: Math.round(innerWidth * 0.4), ok: c.right <= innerWidth * 0.4 + 1 }; }, id);
    }
    res.contrastErrors = (res.contrastErrors || []).concat(errors.slice(0, 5));
    await b.close(); save();
  }
  const all = Object.values(res.contrast).flatMap((o) => Object.values(o));
  res.contrastSummary = { n: all.length, min: Math.min(...all), under45: Object.entries(res.contrast).flatMap(([k, o]) => Object.entries(o).filter(([, v]) => v < 4.5).map(([s, v]) => k + " " + s + " " + v)) };
  res.textOverObjectFails = Object.entries(res.textOverObject).filter(([, v]) => !v.ok).map(([k]) => k);
  save();
}

// ---- sticky: stage pinned under the header through the section, gone after it
if (want("sticky")) {
  res.sticky = {};
  for (const w of [390, 1280]) {
    const { b, page } = await open(w);
    await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(600);
    const rows = [];
    for (const id of IDS) {
      const r = { id, pinned: [], after: null, before: null };
      for (const p of [-0.08, 0, 0.2, 0.4, 0.6, 0.8, 1, 1.12]) {
        await go(page, await yAt(page, id, p)); await page.waitForTimeout(120);
        const t = await page.evaluate((id) => { const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")); const st = document.querySelector("#" + id + " .station-stage").getBoundingClientRect(); return { top: Math.round(st.top), bottom: Math.round(st.bottom), hh, vh: innerHeight }; }, id);
        if (p < 0) r.before = t.top > t.hh; else if (p > 1) r.after = t.top < t.hh - 20; else r.pinned.push(Math.abs(t.top - t.hh) <= 1 && t.bottom >= t.vh - 1);
      }
      r.ok = r.before && r.after && r.pinned.every(Boolean); rows.push(r);
    }
    res.sticky[w] = { allOk: rows.every((r) => r.ok), rows };
    await b.close(); save();
  }
}

// ---- keys: Space steps down, End reaches the bottom, Home returns to 0; wheel never stuck through the stations
if (want("keys")) {
  res.keys = {};
  for (const w of [1280]) {
    const { b, page } = await open(w);
    await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(600);
    await page.mouse.click(5, 400);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let last = 0, stuck = 0, presses = 0;
    while (presses < 200) { await page.keyboard.press("Space"); presses++; await page.waitForTimeout(450); const y = await page.evaluate(() => scrollY); if (y <= last + 1 && y < max - 4) stuck++; last = y; if (y >= max - 4) break; }
    await page.keyboard.press("Home"); await page.waitForTimeout(1500); const homeY = await page.evaluate(() => scrollY);
    await page.keyboard.press("End"); await page.waitForTimeout(1800); const endY = await page.evaluate(() => scrollY);
    await go(page, 0); await page.waitForTimeout(300);
    let wl = 0, wstuck = 0, steps = 0; const s6 = await yAt(page, IDS[5], 1.2);
    while (steps < 200) { await page.mouse.move(640, 400); await page.mouse.wheel(0, 400); await page.waitForTimeout(90); steps++; const y = await page.evaluate(() => scrollY); if (y <= wl + 1) wstuck++; wl = y; if (y > s6) break; }
    res.keys[w] = { space: { presses, stuck, reachedEnd: last >= max - 4 }, homeY, end: { endY, max, ok: endY >= max - 4 }, wheel: { steps, stuck: wstuck, passedStation6: wl > s6 } };
    await b.close(); save();
  }
}

// ---- touch at 390: synthesized swipes through the six stations, never stuck
if (want("touch")) {
  const { b, ctx, page } = await open(390, { dpr: 3 });
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(600);
  const cdp = await ctx.newCDPSession(page);
  const end = await yAt(page, IDS[5], 1.2); let last = 0, stuck = 0, n = 0;
  while (n < 80) { await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -500, speed: 1600, gestureSourceType: "touch" }); n++; const y = await page.evaluate(() => scrollY); if (y <= last + 1) stuck++; last = y; if (y > end) break; }
  res.touch = { swipes: n, stuck, passedStation6: last > end };
  await b.close(); save();
}

// ---- perf at 390, CPU x4: draw cost, rAF frame p95, longest task; memory: stations held
if (want("perf")) {
  const { b, ctx, page } = await open(390, { dpr: 3 });
  await page.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)), (window.__ltAt = window.__ltAt || []).push({ d: Math.round(e.duration), y: Math.round(scrollY), loads: (window.__stationScrub || {}).loads, world: !!document.documentElement.classList.contains("world-live") }))).observe({ type: "longtask" }); });
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(page);
  await page.mouse.wheel(0, 10); await page.waitForTimeout(1500);
  await go(page, await yAt(page, IDS[0], -0.3)); await page.waitForTimeout(2500);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => { window.__ft = []; let l = 0; const f = (t) => { if (l) window.__ft.push(t - l); l = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__lt.length = 0; window.__stationScrub.drawMs.length = 0; });
  const end = await yAt(page, IDS[5], 1.1); let y = 0, n = 0, heldMax = 0, cachedMax = 0;
  while (n < 120) { await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -260, speed: 900, gestureSourceType: "touch" }); n++; y = await page.evaluate(() => scrollY); const m = await page.evaluate(() => ({ h: window.__stationScrub.held.length, c: window.__stationScrub.cached().length })); heldMax = Math.max(heldMax, m.h); cachedMax = Math.max(cachedMax, m.c); if (y > end) break; }
  const r = await page.evaluate(() => { window.__stop = true; const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor(s.length * p)] * 10) / 10 : null; }; return { drawP95: q(window.__stationScrub.drawMs, 0.95), drawMax: q(window.__stationScrub.drawMs, 1 - 1e-9), draws: window.__stationScrub.drawMs.length, frameP95: q(window.__ft, 0.95), frames: window.__ft.length, longTasks: window.__lt.length, longestTask: Math.max(0, ...window.__lt), cachedNow: window.__stationScrub.cached(), longAt: (window.__ltAt || []).filter((e) => e.d >= 50).slice(-8) }; });
  res.perf390x4 = { ...r, swipes: n, heldMaxStations: heldMax, cachedMaxKeys: cachedMax };
  await b.close(); save();
}

// ---- requests: nothing heavy before the first input; station 1 frame 0 after it
if (want("requests")) {
  res.requests = {};
  for (const w of [390, 1280]) {
    const { b, page, reqs, errors } = await open(w);
    await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(2500);
    const before = reqs.filter((r) => /frames\/shop|three|\.glb|world\.js|shop-station/i.test(r.u)).map((r) => r.u);
    await page.mouse.wheel(0, 40); await page.waitForTimeout(2000);
    const after = reqs.filter((r) => /frames\/shop/i.test(r.u)).map((r) => r.u.split("/").pop().split("?")[0]);
    res.requests[w] = { heavyBeforeFirstScroll: before, framesAfterFirstScroll: [...new Set(after)].slice(0, 6), errors: errors.slice(0, 5) };
    await b.close(); save();
  }
}
srv.close(); process.exit(0);
