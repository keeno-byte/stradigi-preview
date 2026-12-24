// w9 round-3 checks. usage: node check.mjs <site> <baselineSite> <out> [only]
// One browser at a time, closed after each run (swap is high on this Mac).
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";
import { createServer } from "node:http";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const [SITE, BASE_SITE, OUT, ONLY] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".json": "application/json", ".woff2": "font/woff2", ".mp4": "video/mp4", ".ico": "image/x-icon" };
const serve = async (root) => { const s = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(root, p); if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); }); await new Promise((o) => s.listen(0, "127.0.0.1", o)); return { s, base: "http://127.0.0.1:" + s.address().port }; };
const A = await serve(SITE), B = await serve(BASE_SITE);
const ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const res = existsSync(join(OUT, "checks.json")) ? JSON.parse(readFileSync(join(OUT, "checks.json"), "utf8")) : {};
const save = () => writeFileSync(join(OUT, "checks.json"), JSON.stringify(res, null, 2));
const want = (k) => !ONLY || ONLY.split(",").includes(k);
const H = (w) => (w < 500 ? 844 : w < 1000 ? 1024 : w > 1600 ? 1080 : 800);
async function open(base, w, o = {}) {
  const b = await chromium.launch({ args: ARGS, executablePath: CHROME });
  const mobile = w < 500;
  const ctx = await b.newContext({ viewport: { width: w, height: o.h || H(w) }, deviceScaleFactor: o.dpr || (mobile ? 3 : 1), isMobile: mobile, hasTouch: mobile, reducedMotion: o.reduced ? "reduce" : "no-preference", javaScriptEnabled: !o.nojs });
  const page = await ctx.newPage(); const errors = []; const imgs = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url().replace(base, "")); if (/\.(webp|jpg|png)/.test(r.url())) imgs.push(r.url().replace(base, "").split("?")[0]); });
  return { b, ctx, page, errors, imgs };
}

// ---- layout, targets, scroll, Home, first-screen shots at five widths
if (want("layout")) {
  res.layout = {};
  for (const w of [360, 390, 768, 1280, 1920]) {
    const { b, page, errors } = await open(A.base, w, { dpr: w < 500 ? 2 : 1 });
    await page.goto(A.base + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(1500);
    await page.screenshot({ path: join(OUT, `first-${w}.png`) });
    const first = await page.evaluate(() => {
      const vh = innerHeight; const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right) }; };
      const btns = [...document.querySelectorAll(".glass-cta .btn")].map((e) => { const r = e.getBoundingClientRect(); return { t: e.innerText, bottom: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; });
      const rail = document.querySelector(".rail").getBoundingClientRect();
      return { vh, poster: q(".glass-poster"), eyebrow: q(".glass-eyebrow"), title: q(".glass-title"), body: q(".glass-body"), btns, railTop: Math.round(rail.top), ctaAboveFold: btns.every((x) => x.bottom <= Math.min(vh, rail.top < vh * 0.5 ? vh : rail.top)) };
    });
    const t6 = await page.evaluate(() => { const small = []; let n = 0; document.querySelectorAll("a[href],button,summary,input,select,textarea,[role=button]").forEach((e) => { if (!e.checkVisibility({ checkVisibilityCSS: true })) return; const r = e.getBoundingClientRect(); if (!r.width) return; n++; if (r.width < 44 || r.height < 44) small.push({ t: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }); }); return { targets: n, under44: small.length, list: small.slice(0, 20) }; });
    const ov = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    // scroll the whole page with the wheel: never stuck
    let last = -1, stuck = 0, maxStuck = 0, steps = 0; const shots = [];
    const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    while (steps < 220) { await page.mouse.move(w / 2, 300); await page.mouse.wheel(0, 500); await page.waitForTimeout(110); steps++; const y = await page.evaluate(() => scrollY); if (y <= last + 1 && y < total - 4) { stuck++; maxStuck = Math.max(maxStuck, stuck); } else stuck = 0; if (y >= total - 4) break; last = y; }
    await page.waitForTimeout(900);
    const endY = await page.evaluate(() => scrollY); const total2 = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await page.screenshot({ path: join(OUT, `bottom-${w}.png`) });
    const ov2 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    // Home: the logo link (the nav's first link) from the bottom of the page
    await page.click(".nav-logo"); await page.waitForLoadState("load"); await page.waitForTimeout(800);
    const homeY = await page.evaluate(() => scrollY);
    res.layout[w] = { first, t6, overflow: Math.max(ov.sw - ov.cw, ov2.sw - ov2.cw, 0), scroll: { steps, endY, total: total2, maxStuck, reachedEnd: endY >= total2 - 4 }, homeY, errors: errors.slice(0, 10) };
    await b.close(); save();
  }
}

// ---- station frames, JS on (live world) at 390 and 1280
if (want("frames")) {
  for (const w of [390, 1280]) {
    const { b, page } = await open(A.base, w, { dpr: 1 });
    await page.goto(A.base + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
    for (const id of ["smart-automation", "authority-builder", "growth-mentorship", "how-it-works", "who-we-help", "pricing", "contact"]) {
      await page.evaluate((id) => { const e = document.getElementById(id); scrollTo(0, e.getBoundingClientRect().top + scrollY - (id === "contact" ? 0 : 60)); }, id);
      await page.waitForTimeout(2200); await page.screenshot({ path: join(OUT, `live-${w}-${id}.png`) });
    }
    await b.close();
  }
}

// ---- keyboard: every visible focusable reached, in order, on screen, with a ring
if (want("kb")) {
  res.kb = {};
  for (const w of [390, 1280]) {
    const { b, page } = await open(A.base, w, { dpr: 1 });
    await page.goto(A.base + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(1200);
    const info = await page.evaluate(() => {
      const all = [...document.querySelectorAll("a[href],button,summary,input,select,textarea,[tabindex]")];
      const oldDef = all.filter((e) => e.tabIndex >= 0 && getComputedStyle(e).display !== "none").length;
      const vis = all.filter((e) => e.tabIndex >= 0 && e.checkVisibility({ checkVisibilityCSS: true }) && !e.closest("[inert]"));
      vis.forEach((e, i) => e.setAttribute("data-kb", i));
      const hidden = all.filter((e) => !vis.includes(e)).map((e) => (e.innerText || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 20));
      return { oldDef, n: vis.length, hidden };
    });
    const order = []; const bad = [];
    for (let i = 0; i < info.n + 8; i++) {
      await page.keyboard.press("Tab"); await page.waitForTimeout(120);
      const f = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return null; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow && cs.boxShadow !== "none"); return { k: e.getAttribute("data-kb"), t: (e.innerText || e.getAttribute("aria-label") || "").trim().slice(0, 24), ring, on: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }; });
      if (!f) break;
      // html has scroll-behavior: smooth (base.css), so focus scrolling animates: re-check after it settles.
      if (!f.on) { await page.waitForTimeout(900); f.on = await page.evaluate(() => { const r = document.activeElement.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; }); f.late = true; }
      if (order.length && f.k === order[0].k) break; order.push(f); if (!f.ring || !f.on) bad.push(f);
    }
    const reached = new Set(order.map((o) => o.k).filter((k) => k !== null)).size;
    const inOrder = order.every((o, i) => i === 0 || +o.k > +order[i - 1].k || o.k === null);
    res.kb[w] = { visibleFocusable: info.n, reached, inDomOrder: inOrder, first: order.slice(0, 3).map((o) => o.t), oldDefinitionCount: info.oldDef, notCounted: info.hidden, noRingOrOffscreen: bad.slice(0, 10), badCount: bad.length };
    await b.close(); save();
  }
}

// ---- first paint on slow 4G (same throttle as wild-r2-checks c7)
if (want("paint")) {
  res.paint = {};
  for (const w of [390, 1280]) {
    const runs = [];
    for (let k = 0; k < 3; k++) {
      const { b, ctx, page, errors } = await open(A.base, w);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Network.enable"); await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
      await page.addInitScript(() => { window.__t = { el: {} };
        new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__t.el[e.identifier] = Math.round(e.renderTime || e.loadTime); })).observe({ type: "element", buffered: true });
        new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__t.lcp = Math.round(e.startTime); })).observe({ type: "largest-contentful-paint", buffered: true });
        const poll = () => { const h = document.querySelector("h1"); if (h && !window.__t.h1fonts) { const r = h.getBoundingClientRect(); if (r.width > 0 && r.top < innerHeight && document.fonts.status === "loaded") window.__t.h1fonts = Math.round(performance.now()); } if (!window.__t.h1fonts) requestAnimationFrame(poll); }; requestAnimationFrame(poll); });
      const reqs = []; page.on("request", (r) => reqs.push(r.url()));
      await page.goto(A.base + "/index.html", { waitUntil: "commit" }); await page.waitForTimeout(7000);
      const t = await page.evaluate(() => ({ ...window.__t, fcp: Math.round((performance.getEntriesByName("first-contentful-paint")[0] || {}).startTime || 0), still: performance.getEntriesByType("resource").filter((e) => /still|shop-/.test(e.name)).map((e) => ({ n: e.name.split("/").pop(), end: Math.round(e.responseEnd), kb: Math.round(e.encodedBodySize / 1024) })) }));
      runs.push({ poster: t.el["hero-poster"], title: t.el["hero-title"], titleWithFonts: t.h1fonts, fcp: t.fcp, lcp: t.lcp, still: t.still, heavyBeforeScroll: reqs.filter((u) => /three|\.glb|frames\/|world\.js/i.test(u)).length, errors: errors.slice(0, 5) });
      await b.close();
    }
    const med = (k) => runs.map((r) => r[k]).filter((x) => x != null).sort((a, b) => a - b)[1];
    res.paint[w] = { medianPoster: med("poster"), medianTitle: med("title"), medianTitleWithFonts: med("titleWithFonts"), medianFcp: med("fcp"), runs };
    save();
  }
}

// ---- still tiers: no JS and reduced motion: shots, copy, links, which stills load
if (want("tiers")) {
  res.tiers = {};
  for (const mode of ["nojs", "reduced"]) for (const w of [390, 1280]) {
    const { b, page, errors, imgs } = await open(A.base, w, { dpr: 1, nojs: mode === "nojs", reduced: mode === "reduced" });
    await page.goto(A.base + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(800);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 700) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(60); }
    await page.waitForTimeout(800);
    for (const id of ["smart-automation", "business-engine", "growth-mentorship", "how-it-works", "pricing", "contact"]) {
      await page.evaluate((id) => { const e = document.getElementById(id); scrollTo({ top: e.getBoundingClientRect().top + scrollY - 60, behavior: "instant" }); }, id);
      await page.waitForTimeout(250); await page.screenshot({ path: join(OUT, `${mode}-${w}-${id}.png`) });
    }
    const d = await page.evaluate(() => ({ chars: document.body.innerText.length, links: document.querySelectorAll("a[href]").length, stationBg: [...document.querySelectorAll(".station")].map((s) => (getComputedStyle(s).backgroundImage.match(/img\/([^")]+)/) || [])[1] || "none") }));
    res.tiers[mode + "-" + w] = { ...d, stillsLoaded: [...new Set(imgs.filter((u) => /still|shop-/.test(u)))], oldStills: imgs.filter((u) => /wild-still-(smart|author|business|financ|produc|growth|contact|glass)/.test(u)).length, errors: errors.slice(0, 8) };
    await b.close(); save();
  }
}

// ---- contrast on rendered pixels: copy made transparent, the ground behind
// each line screenshotted, the brightest 2 % of ground pixels against the
// text colour (worst case for light text on a dark ground).
if (want("contrast")) {
  res.contrast = {};
  const SEL = [".glass-eyebrow", ".glass-title", ".glass-body", ".glass-cta .btn-secondary", ".street-window h3", ".street-window p", ".street-window .num", ".price-card .amount", ".price-card p.desc", ".price-card h3", ".finale-head h2", ".finale-lede", ".station-scene .station-tagline"];
  for (const w of [360, 390, 1280]) for (const mode of ["live", "reduced"]) {
    const { b, page } = await open(A.base, w, { dpr: 1, reduced: mode === "reduced" });
    await page.goto(A.base + "/index.html", { waitUntil: "load" }); await page.waitForTimeout(1200);
    const out = {};
    for (const sel of SEL) {
      const ok = await page.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; scrollTo(0, e.getBoundingClientRect().top + scrollY - innerHeight / 2); return true; }, sel);
      if (!ok) continue; await page.waitForTimeout(sel.startsWith(".glass") ? 200 : 1500);
      const info = await page.evaluate((sel) => { const e = document.querySelector(sel); const color = getComputedStyle(e).color; const r = e.getBoundingClientRect(); window.__c = document.createElement("style"); window.__c.textContent = `${sel}, ${sel} * { color: transparent !important; -webkit-text-stroke: 0 !important; text-decoration-color: transparent !important; }`; document.head.appendChild(window.__c); return { color, x: Math.max(0, r.left), y: Math.max(0, r.top), w: Math.min(r.width, innerWidth - Math.max(0, r.left)), h: Math.min(r.height, innerHeight - Math.max(0, r.top)) }; }, sel);
      if (info.w < 2 || info.h < 2) { await page.evaluate(() => window.__c.remove()); continue; }
      await page.waitForTimeout(80);
      const buf = await page.screenshot({ clip: { x: info.x, y: info.y, width: info.w, height: info.h } });
      await page.evaluate(() => window.__c.remove());
      const r = await page.evaluate(async ({ b64, color }) => {
        const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
        const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d"); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data;
        const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        const L = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
        const ls = []; for (let i = 0; i < d.length; i += 4) ls.push(L(d[i], d[i + 1], d[i + 2])); ls.sort((a, b) => a - b);
        const m = color.match(/[\d.]+/g).map(Number); const Lt = L(m[0], m[1], m[2]);
        const cr = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        const p98 = ls[Math.floor(ls.length * 0.98)], p2 = ls[Math.floor(ls.length * 0.02)];
        return Math.round(Math.min(cr(Lt, p98), cr(Lt, p2)) * 100) / 100;
      }, { b64: buf.toString("base64"), color: info.color });
      out[sel] = r;
    }
    res.contrast[w + "-" + mode] = out; await b.close(); save();
  }
}

// ---- facts: every sentence on the page is on the f17c8cb page or in the source of truth
if (want("facts")) {
  const norm = (s) => s.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ").replace(/\s*[→]\s*$/, "").trim().toLowerCase();
  const sentences = (t) => t.split(/\n+/).flatMap((l) => l.split(/(?<=[.!?])\s+/)).map(norm).filter((s) => s.length > 2);
  const sot = norm(readFileSync(join(SITE, "docs/STRADIGI_SOURCE_OF_TRUTH.md"), "utf8").replace(/[*_`]/g, ""));
  const grab = async (base, raw) => { const { b, page } = await open(base, 1280, { dpr: 1, nojs: true }); await page.goto(base + "/index.html", { waitUntil: "load" }); const t = await page.evaluate((raw) => { if (!raw) return document.body.innerText; const c = document.body.cloneNode(true); c.querySelectorAll("script,style,noscript").forEach((e) => e.remove()); c.querySelectorAll("p,h1,h2,h3,li,div,span,a,blockquote,cite,figcaption").forEach((e) => e.append("\n")); return document.body.innerText + "\n" + c.textContent; }, raw); await b.close(); return t; };
  const now = sentences(await grab(A.base)); const was = new Set(sentences(await grab(B.base, true)));
  const wasAll = [...was].join(" | ");
  const added = [...new Set(now)].filter((s) => !was.has(s));
  const notFound = added.filter((s) => !sot.includes(s.replace(/[.!?]$/, "")) && !wasAll.includes(s.replace(/[.!?]$/, "")));
  res.facts = { sentencesNow: now.length, added: added.length, newNotInBaselineOrSoT: notFound, baselineGone: [...was].filter((s) => !now.includes(s)).length };
  save();
}
A.s.close(); B.s.close(); process.exit(0);
