// w15 copy of proof/w13/verify.mjs (playwright from authority-builder-engine). w13 checks. usage: node verify.mjs <siteDir> <outDir> <only comma list: paint,cls,perf,keys,layout,contrast,rm,nojs>
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, existsSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname } from "node:path";
const require = createRequire("/Users/keenoarrington/authority-builder-engine/package.json");
const { chromium, webkit } = require("playwright");
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [SITE, OUT, ONLY = ""] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const want = (k) => !ONLY || ONLY.split(",").includes(k);
const T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".ico": "image/x-icon" };
const srv = createServer((q, r) => { let p = join(SITE, decodeURIComponent(q.url.split("?")[0])); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html"); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(p)] || "application/octet-stream" }); r.end(readFileSync(p)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const BASE = `http://127.0.0.1:${srv.address().port}`;
const resF = join(OUT, "checks.json"); const res = existsSync(resF) ? JSON.parse(readFileSync(resF, "utf8")) : {}; const save = () => writeFileSync(resF, JSON.stringify(res, null, 1));
const H = (w) => (w < 500 ? 844 : w < 1000 ? 1024 : w > 1600 ? 1080 : 800);
async function open(w, o = {}) {
  const b = await chromium.launch({ executablePath: CHROME }); const mobile = w < 500;
  const ctx = await b.newContext({ viewport: { width: w, height: H(w) }, deviceScaleFactor: o.dpr || (mobile ? 3 : 1), isMobile: mobile, hasTouch: mobile, reducedMotion: o.rm ? "reduce" : "no-preference", javaScriptEnabled: !o.nojs });
  const page = await ctx.newPage(); const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url()); });
  return { b, ctx, page, errors };
}
const flightY = (page, p) => page.evaluate((p) => { const f = document.querySelector(".flight"); const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60; const st = f.querySelector(".flight-stage"); return Math.round(f.getBoundingClientRect().top + scrollY - hh + (f.offsetHeight - (st.offsetHeight || 0)) * p); }, p);
const go = (page, y) => page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
const slow4g = async (ctx, page) => { const cdp = await ctx.newCDPSession(page); await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true }); await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 }); return cdp; };

if (want("paint")) { res.paint = {};
  for (const w of [390, 1280]) { const runs = [];
    for (let k = 0; k < 3; k++) { const { b, ctx, page, errors } = await open(w); await slow4g(ctx, page);
      await page.addInitScript(() => { window.__t = { el: {} }; new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__t.el[e.identifier] = Math.round(e.renderTime || e.loadTime); })).observe({ type: "element", buffered: true }); });
      const reqs = []; page.on("request", (r) => reqs.push(r.url()));
      await page.goto(BASE + "/index.html", { waitUntil: "commit" }); await page.waitForTimeout(7000);
      const t = await page.evaluate(() => window.__t.el);
      runs.push({ poster: t["hero-poster"], title: t["hero-title"], heavyBeforeScroll: reqs.filter((u) => /three|\.glb|frames\/|world\.js|shop-flight/i.test(u)).length, errors: errors.length });
      await b.close(); }
    const med = (k) => runs.map((r) => r[k]).filter((x) => x != null).sort((a, b) => a - b)[1];
    res.paint[w] = { medianPoster: med("poster"), medianTitle: med("title"), runs }; save(); } }

if (want("cls")) { res.cls = {};
  for (const w of [390, 1280]) { const { b, ctx, page } = await open(w); await slow4g(ctx, page);
    await page.addInitScript(() => { window.__ls = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) window.__ls.push({ v: +e.value.toFixed(4), t: Math.round(e.startTime), src: (e.sources || []).map((s) => (s.node && (s.node.className || s.node.nodeName)) + "").slice(0, 3) }); })).observe({ type: "layout-shift", buffered: true }); });
    await page.goto(BASE + "/index.html", { waitUntil: "commit" }); await page.waitForTimeout(9000);
    const ls = await page.evaluate(() => window.__ls); res.cls[w] = { total: +ls.reduce((a, e) => a + e.v, 0).toFixed(4), shifts: ls.slice(0, 8), height: await page.evaluate(() => document.documentElement.scrollHeight) };
    await b.close(); save(); } }

if (want("perf")) { const { b, ctx, page, errors } = await open(390);
  await page.addInitScript(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: "longtask" }); });
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(1200);
  const cdp = await ctx.newCDPSession(page);
  await page.mouse.wheel(0, 10); await page.waitForTimeout(1200);
  await go(page, await flightY(page, -0.02)); await page.waitForTimeout(2500);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => { window.__ft = []; let l = 0; const f = (t) => { if (l) window.__ft.push(t - l); l = t; if (!window.__stop) requestAnimationFrame(f); }; requestAnimationFrame(f); window.__lt.length = 0; window.__flight.drawMs.length = 0; });
  const end = await flightY(page, 1.0); let n = 0, cachedMax = 0, stuck = 0, prev = -1;
  while (n < 160) { await cdp.send("Input.synthesizeScrollGesture", { x: 195, y: 600, yDistance: -260, speed: 900, gestureSourceType: "touch" }); n++;
    const m = await page.evaluate(() => ({ y: scrollY, c: window.__flight.cached() })); cachedMax = Math.max(cachedMax, m.c); if (m.y === prev) stuck++; prev = m.y; if (m.y > end) break; }
  const r = await page.evaluate(() => { window.__stop = true; const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s.length ? Math.round(s[Math.floor(s.length * p)] * 10) / 10 : null; }; return { drawP95: q(window.__flight.drawMs, 0.95), frameP95: q(window.__ft, 0.95), frames: window.__ft.length, longTasks: window.__lt.length, longestTask: Math.max(0, ...window.__lt), heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576 * 10) / 10 : null }; });
  res.perf390x4 = { ...r, swipes: n, stuckSwipes: stuck, cachedMax, errors }; await b.close(); save(); }

if (want("keys")) { res.keys = {};
  for (const w of [390, 1280]) { const { b, page, errors } = await open(w); await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
    const out = {}; await page.mouse.click(5, H(w) - 120).catch(() => {}); await go(page, await flightY(page, 0.3)); await page.waitForTimeout(600);
    let y0 = await page.evaluate(() => scrollY); await page.keyboard.press("Space"); await page.waitForTimeout(700); out.space = (await page.evaluate(() => scrollY)) - y0;
    y0 = await page.evaluate(() => scrollY); await page.mouse.wheel(0, 400); await page.waitForTimeout(700); out.wheel = (await page.evaluate(() => scrollY)) - y0;
    await page.keyboard.press("End"); await page.waitForTimeout(1200); out.endAtBottom = await page.evaluate(() => Math.abs(scrollY + innerHeight - document.documentElement.scrollHeight) < 4);
    await page.keyboard.press("Home"); await page.waitForTimeout(1200); out.homeY = await page.evaluate(() => scrollY);
    // Rail dots land on the dwell
    if (w === 1280) { out.rail = []; for (let k = 0; k < 6; k++) { await page.locator(".rail-dot").nth(k).click(); await page.waitForTimeout(1600); out.rail.push(await page.evaluate((k) => { const a = document.querySelectorAll(".flight .station")[k]; return { o: getComputedStyle(a.querySelector(".station-copy")).opacity, f: Math.round(window.__flight.frame()) }; }, k)); } }
    // Tab stops: visible and ringed
    await page.keyboard.press("Home"); await page.waitForTimeout(600); let bad = []; const seen = new Set();
    for (let k = 0; k < 70; k++) { await page.keyboard.press("Tab"); await page.waitForTimeout(900); const s = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); let o = 1, n = e; while (n && n.nodeType === 1) { o *= +getComputedStyle(n).opacity; n = n.parentElement; } return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30), vis: r.bottom > 0 && r.top < innerHeight && r.width > 0, o: +o.toFixed(2), ring: cs.outlineStyle !== "none" || cs.boxShadow !== "none", h: Math.round(r.height), w: Math.round(r.width) }; }); if (!s) continue; const key = s.t + k; seen.add(key); if (!s.vis || s.o < 0.99 || !s.ring) bad.push(s); }
    out.tabBad = bad.slice(0, 8); out.tabBadN = bad.length; out.errors = errors; res.keys[w] = out; await b.close(); save(); } }

if (want("layout")) { res.layout = {};
  for (const w of [360, 390, 768, 1280, 1920]) { const { b, page, errors } = await open(w); await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(600);
    await page.mouse.wheel(0, 50); await page.waitForTimeout(800);
    let ov = 0; for (const p of [0.1, 0.5, 0.9]) { await go(page, await flightY(page, p)); await page.waitForTimeout(500); ov = Math.max(ov, await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)); }
    const small = await page.evaluate(() => [...document.querySelectorAll("a,button,summary")].filter((e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && cs.visibility !== "hidden" && (r.height < 44 || r.width < 44) && !e.closest(".site-footer, p, li:not(.rail-dots li)"); }).map((e) => (e.textContent || e.className).trim().slice(0, 24)).slice(0, 8));
    res.layout[w] = { overflow: ov, smallTargets: small, errors }; await b.close(); save(); } }

if (want("contrast")) { res.contrast = {};
  for (const w of [390, 1280]) { const { b, page } = await open(w, { dpr: 1 }); await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(600); await page.mouse.wheel(0, 50); await page.waitForTimeout(800);
    const boxes = [];
    for (let k = 0; k < 6; k++) { const y = await page.evaluate((k) => { const a = document.querySelectorAll(".flight .station")[k]; return a.getBoundingClientRect().top + scrollY - 60 + a.offsetHeight * 0.3; }, k); await go(page, Math.round(y)); await page.waitForTimeout(1800);
      const bx = await page.evaluate((k) => { const a = document.querySelectorAll(".flight .station")[k]; const els = [...a.querySelectorAll(".station-num, h2 a, .station-tagline, summary")]; const r = els.map((e) => { const q = e.getBoundingClientRect(); return { sel: e.className || e.tagName, x: Math.round(q.x), y: Math.round(q.y), w: Math.round(q.width), h: Math.round(q.height), c: getComputedStyle(e).color }; }); document.querySelectorAll(".flight .station-copy").forEach((c) => c.style.visibility = "hidden"); return { o: getComputedStyle(a.querySelector(".station-copy")).opacity, r }; }, k);
      await page.screenshot({ path: join(OUT, `bg-${w}-${k + 1}.png`) }); await page.evaluate(() => document.querySelectorAll(".flight .station-copy").forEach((c) => c.style.visibility = ""));
      await page.screenshot({ path: join(OUT, `dwell-${w}-${k + 1}.png`) }); boxes.push(bx); }
    res.contrast[w] = boxes; await b.close(); save(); } }

for (const mode of ["rm", "nojs"]) if (want(mode)) { const { b, page, errors } = await open(390, { [mode]: true });
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
  const r = await page.evaluate(() => ({ words: document.body.innerText.split(/\s+/).length, links: [...document.querySelectorAll("a")].filter((a) => a.getBoundingClientRect().height > 0).length, stations: [...document.querySelectorAll(".flight .station")].map((a) => Math.round(a.getBoundingClientRect().height)), stillShown: [...document.querySelectorAll(".flight .station-still")].filter((e) => getComputedStyle(e).display !== "none").length, stage: getComputedStyle(document.querySelector(".flight-stage")).display }));
  await go(page, await page.evaluate(() => document.querySelector("#business-engine").getBoundingClientRect().top + scrollY - 60)); await page.waitForTimeout(800); await page.screenshot({ path: join(OUT, `${mode}-390-st3.png`) });
  res[mode] = { ...r, errors }; await b.close(); save(); }
if (want("webkit")) { const b = await webkit.launch(process.env.WEBKIT ? { executablePath: process.env.WEBKIT } : {}); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }); const page = await ctx.newPage(); const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); }); page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
  for (const p of [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1.05]) { await go(page, await flightY(page, p)); await page.waitForTimeout(900); }
  await page.screenshot({ path: join(OUT, "webkit-390-end.png") }); await go(page, await flightY(page, 0.25)); await page.waitForTimeout(1500); await page.screenshot({ path: join(OUT, "webkit-390-f25.png") });
  res.webkit390 = { errors, overflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), frame: await page.evaluate(() => window.__flight && window.__flight.frame()) }; await b.close(); save(); }
if (want("six")) { res.six = {}; for (const w of [390, 1280]) { const { b, page } = await open(w); await page.goto(BASE + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
  const n = await page.locator("a:has-text('See the six systems')").count(); const out = [];
  for (let i = 0; i < n; i++) { await page.keyboard.press("Home"); await page.waitForTimeout(900); const l = page.locator("a:has-text('See the six systems')").nth(i); await l.focus(); await page.waitForTimeout(1200);
    out.push(await l.evaluate((e) => { const r = e.getBoundingClientRect(); return { y: Math.round(r.top), b: Math.round(r.bottom), ih: innerHeight, sy: Math.round(scrollY), inMenu: !!e.closest("nav, .mobile-menu, [hidden]"), disp: getComputedStyle(e).display, vis: getComputedStyle(e).visibility, path: e.parentElement.className }; })); }
  res.six[w] = out; await b.close(); save(); } }
console.log(JSON.stringify(res).slice(0, 3000));
srv.close();
