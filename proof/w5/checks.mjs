#!/usr/bin/env node
// W5 checks: quiet fallbacks, M3 reversibility, lightmap path, strip, perf
// and watchdog on a copy of the real index.html (proof/w5/tmp-site).
//   node proof/w5/checks.mjs <base-url-of-worktree> <base-url-of-tmp-site>
// Honest limits: Chrome for Testing on this Mac's GPU; 4x CPU throttle is
// Chromium emulation, not a phone; no WebKit run.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const OUT = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const GPU = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];
const [W, SITE] = process.argv.slice(2);
const TEST = W + "/tools/world-test.html";
const R = {};

const INIT = () => {
  window.__ctx = 0;
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const had = this.__gl;
    const c = orig.call(this, type, ...rest);
    if (c && /webgl/.test(type) && !had) { this.__gl = true; window.__ctx++; }
    return c;
  };
  window.__long = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ type: "longtask", buffered: true }); } catch (e) {}
};

async function open(browser, url, { width = 1280, reduced = false } = {}) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 800 }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: reduced ? "reduce" : "no-preference" });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const log = { error: [], warning: [], debug: [] };
  const reqs = [];
  page.on("console", (m) => { const t = m.type(); if (log[t]) log[t].push(m.text().slice(0, 160)); });
  page.on("pageerror", (e) => log.error.push("pageerror: " + e.message));
  page.on("request", (r) => reqs.push(r.url()));
  await page.goto(url, { waitUntil: "load" });
  return { ctx, page, log, reqs };
}
const dbg = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__worldDebug || {})));
const kick = async (page) => {
  await page.mouse.wheel(0, 40);
  await page.waitForFunction(() => window.__worldDebug && (window.__worldDebug.frames > 0 || window.__worldDebug.mode === "no-world"), null, { timeout: 20000 }).catch(() => {});
};
const scrollF = (page, f) => page.evaluate((f) => window.scrollTo(0, Math.round(f * (document.documentElement.scrollHeight - innerHeight))), f);
const summary = (o, d) => ({ mode: d.mode, reason: d.reason, errors: o.log.error.length, warnings: o.log.warning.length, debugLines: o.log.debug.filter((t) => /^world:/.test(t)).length, errorText: o.log.error.slice(0, 2), classNoWorld: null });

async function main() {
  // 1. no WebGL at all
  {
    const b = await chromium.launch({ executablePath: CHROME, args: ["--disable-webgl", "--disable-webgl2", "--disable-3d-apis"] });
    for (const url of [TEST, SITE + "/index.html"]) {
      const o = await open(b, url);
      await kick(o.page); await o.page.waitForTimeout(1200);
      const d = await dbg(o.page);
      const s = summary(o, d);
      s.classNoWorld = await o.page.evaluate(() => document.documentElement.classList.contains("no-world"));
      s.threeFetched = o.reqs.filter((u) => /three|GLTF|\.glb/.test(u)).length;
      R["noWebGL:" + (url.startsWith(SITE) ? "index" : "test")] = s;
      await o.ctx.close();
    }
    await b.close();
  }
  const b = await chromium.launch({ executablePath: CHROME, args: GPU });
  // 2. context lost (WEBGL_lose_context), on the test page and the real index
  for (const url of [TEST, SITE + "/index.html"]) {
    const o = await open(b, url);
    await kick(o.page); await scrollF(o.page, 0.2); await o.page.waitForTimeout(800);
    const before = await dbg(o.page);
    await o.page.evaluate(() => { const c = document.getElementById("world"); const gl = c.getContext("webgl2"); gl.getExtension("WEBGL_lose_context").loseContext(); });
    await o.page.waitForTimeout(600);
    await scrollF(o.page, 0.3); await o.page.waitForTimeout(600);
    const d = await dbg(o.page);
    const s = summary(o, d);
    s.liveBefore = before.mode; s.classNoWorld = await o.page.evaluate(() => document.documentElement.classList.contains("no-world"));
    s.canvasDisplay = await o.page.evaluate(() => getComputedStyle(document.getElementById("world")).display);
    R["contextLost:" + (url.startsWith(SITE) ? "index" : "test")] = s;
    await o.page.screenshot({ path: join(OUT, `ctxlost-${url.startsWith(SITE) ? "index" : "test"}.png`) });
    await o.ctx.close();
  }
  // 3. GLB 404
  {
    const o = await open(b, TEST + "?room=missing");
    await kick(o.page); await o.page.waitForTimeout(1500);
    const d = await dbg(o.page);
    const s = summary(o, d);
    s.classNoWorld = await o.page.evaluate(() => document.documentElement.classList.contains("no-world"));
    s.note = "errors here are the browser's own network line for the 404 if any; page script logs none";
    R["glb404"] = s;
    await o.ctx.close();
  }
  // 4. reduced motion (both pages)
  for (const url of [TEST, SITE + "/index.html"]) {
    const o = await open(b, url, { reduced: true });
    await o.page.mouse.wheel(0, 400); await o.page.waitForTimeout(1200);
    const d = await dbg(o.page);
    const s = summary(o, d);
    s.classNoWorld = await o.page.evaluate(() => document.documentElement.classList.contains("no-world"));
    s.threeFetched = o.reqs.filter((u) => /three|GLTF|\.glb/.test(u)).length;
    R["reduced:" + (url.startsWith(SITE) ? "index" : "test")] = s;
    await o.ctx.close();
  }
  // 5. M3 reversible + lightmap blend proven (placeholder maps)
  {
    const o = await open(b, TEST + "?worldLightmap=placeholder");
    await kick(o.page);
    const shot = async (f) => { await scrollF(o.page, f); await o.page.waitForTimeout(1600); return o.page.screenshot({ clip: { x: 0, y: 0, width: 1280, height: 800 } }); };
    const a1 = await shot(0.3); const d1 = await dbg(o.page);
    await shot(0.75); const d2 = await dbg(o.page);
    const a2 = await shot(0.3); const d3 = await dbg(o.page);
    writeFileSync(join(OUT, "m3-a1.png"), a1); writeFileSync(join(OUT, "m3-a2.png"), a2);
    let diff = 0; for (let i = 0; i < Math.min(a1.length, a2.length); i++) if (a1[i] !== a2[i]) diff++;
    R.m3 = { lightmaps: d1.lightmaps, onAt30: d1.on, onAt75: d2.on, onBackAt30: d3.on, pngBytesDiffer: diff, sameLength: a1.length === a2.length, errors: o.log.error.length, warnings: o.log.warning.length };
    await o.ctx.close();
    // lightmap affects the pixels: same scroll, with and without placeholders
    const o2 = await open(b, TEST);
    await kick(o2.page); await scrollF(o2.page, 0.3); await o2.page.waitForTimeout(1600);
    const n1 = await o2.page.screenshot();
    writeFileSync(join(OUT, "lm-off.png"), n1); writeFileSync(join(OUT, "lm-on.png"), a1);
    R.lightmapVisible = { note: "lm-on.png vs lm-off.png, same scrollY", differ: Buffer.compare(n1, a1) !== 0 };
    await o2.ctx.close();
  }
  // 6. strip: fade and clip at the closing block and footer
  for (const url of [TEST, SITE + "/index.html"]) {
    for (const width of [1280, 390]) {
      const o = await open(b, url, { width });
      await kick(o.page);
      const rows = [];
      for (const f of [0.8, 0.9, 0.96, 1]) {
        await scrollF(o.page, f); await o.page.waitForTimeout(700);
        const d = await dbg(o.page);
        const vis = await o.page.evaluate(() => getComputedStyle(document.getElementById("world")).visibility);
        rows.push({ f, fade: d.fade, clip: d.clip, canvasVisibility: vis });
      }
      const tag = `strip-${url.startsWith(SITE) ? "index" : "test"}-w${width}`;
      await o.page.screenshot({ path: join(OUT, tag + ".png") });
      R[tag] = { rows, errors: o.log.error.length, warnings: o.log.warning.length };
      await o.ctx.close();
    }
  }
  // 7. perf on the real index at 390, 4x CPU, full scroll; contexts; ledger
  {
    const o = await open(b, SITE + "/index.html", { width: 390 });
    const cdp = await o.ctx.newCDPSession(o.page);
    await kick(o.page);
    await o.page.waitForFunction(() => window.__worldDebug.room === "glb" || window.__worldDebug.mode === "no-world", null, { timeout: 20000 }).catch(() => {});
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    const H = await o.page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let y = 0; y <= H; y += 90) { await o.page.evaluate((y) => window.scrollTo(0, y), y); await o.page.waitForTimeout(40); }
    await o.page.waitForTimeout(800);
    const d = await dbg(o.page);
    const ctxN = await o.page.evaluate(() => window.__ctx);
    const long = await o.page.evaluate(() => window.__long);
    R.perf390x4 = { mode: d.mode, reason: d.reason, dpr: d.dpr, frameP95: d.frameP95, frames: d.frames, contexts: ctxN, textureBytes: d.textureBytes, textureMB: +(d.textureBytes / 1048576).toFixed(2), phoneTier: d.phoneTier, longMax: Math.max(0, ...long), longTotal: long.reduce((a, c) => a + c, 0), errors: o.log.error.length, warnings: o.log.warning.length };
    await o.ctx.close();
  }
  // 8. watchdog on the real index: ?worldSlow=60
  {
    const o = await open(b, SITE + "/index.html?worldSlow=60", { width: 390 });
    await kick(o.page);
    const seen = [];
    for (let i = 0; i < 40; i++) {
      await o.page.evaluate((i) => window.scrollTo(0, 200 + i * 60), i);
      await o.page.waitForTimeout(150);
      const d = await dbg(o.page);
      const last = seen[seen.length - 1];
      const k = d.mode + "/" + d.reason + "/dpr" + d.dpr;
      if (k !== last) seen.push(k);
      if (d.mode === "no-world") break;
    }
    const d = await dbg(o.page);
    R.watchdogIndex = { sequence: seen, final: d.mode + ":" + d.reason, classNoWorld: await o.page.evaluate(() => document.documentElement.classList.contains("no-world")), errors: o.log.error.length, warnings: o.log.warning.length };
    await o.page.screenshot({ path: join(OUT, "watchdog-index-390.png") });
    await o.ctx.close();
  }
  await b.close();
  writeFileSync(join(OUT, "checks.json"), JSON.stringify(R, null, 1));
  console.log("ok checks");
}
main().catch((e) => { writeFileSync(join(OUT, "checks.json"), JSON.stringify({ ...R, crash: String(e && e.stack) }, null, 1)); console.log("crash", e.message); process.exit(1); });
