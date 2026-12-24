#!/usr/bin/env node
// W2 harness for js/world.js on tools/world-test.html (CONCEPT.md s3 checks 5, 8, 9, 10 + M2).
//   node proof/w2/world-harness.mjs http://127.0.0.1:8871/tools/world-test.html
// Writes proof/w2/results.json and stills proof/w2/w<width>-p<pct>.png.
// Honest limits: Chromium only; touch is CDP synthesizeScrollGesture; CPU
// throttle is Chromium's 4x emulation, not a phone; GPU is this Mac's.
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");

const URL_ = process.argv[2];
const OUT = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const ARGS = ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"];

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
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { window.__long.push(Math.round(e.duration)); (window.__longAt = window.__longAt || []).push(Math.round(e.startTime) + ":" + Math.round(e.duration)); })).observe({ type: "longtask", buffered: true });
  } catch (e) {}
};

async function run(width, opts) {
  const mobile = width < 768;
  // Full Chrome for Testing (new headless) rather than the headless shell:
  // the shell is not installed for this Playwright build, and new headless
  // gets the Mac's GPU, which failIfMajorPerformanceCaveat needs.
  const browser = await chromium.launch({ args: ARGS, executablePath: CHROME });
  const ctx = await browser.newContext({
    viewport: { width, height: mobile ? 844 : 800 },
    deviceScaleFactor: mobile ? 3 : 2,
    isMobile: mobile,
    hasTouch: mobile,
    reducedMotion: opts.reduced ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  await page.addInitScript(INIT);
  const errors = [];
  const reqs = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("request", (r) => reqs.push(r.url()));
  const cdp = await ctx.newCDPSession(page);
  const url = URL_ + (opts.slow ? "?worldSlow=" + opts.slow : "");
  await page.goto(url, { waitUntil: "load" });
  await page.waitForTimeout(800);
  const threeBeforeScroll = reqs.filter((u) => /three|GLTF|\.glb/.test(u)).length;
  const res = { width, opts, threeBeforeScroll };
  if (opts.throttle) await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.throttle });

  // first input, then wait for live
  await page.mouse.move(width / 2, 300);
  if (mobile) await cdp.send("Input.synthesizeScrollGesture", { x: width / 2, y: 500, yDistance: -40, speed: 800, gestureSourceType: "touch", preventFling: true });
  else await page.mouse.wheel(0, 40);
  await page.waitForFunction(() => ["live", "no-world"].includes(window.__worldDebug.mode), null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  res.modeAfterBoot = await page.evaluate(() => window.__worldDebug.mode + "/" + window.__worldDebug.reason);

  if (opts.reduced || opts.slow) {
    // keep moving so frames run; slow run must trip DPR then stills
    const trail = [];
    for (let i = 0; i < 40; i++) {
      await page.mouse.wheel(0, 60);
      await page.waitForTimeout(150);
      trail.push(await page.evaluate(() => window.__worldDebug.dpr + ":" + window.__worldDebug.mode));
    }
    res.trail = [...new Set(trail)];
  } else {
    // Scroll top to bottom; every step must move scrollY by what was asked
    // (or hit the bottom). A step that does not move = scroll trapped.
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    let trapped = 0, steps = 0, prev = await page.evaluate(() => scrollY);
    while (prev < max - 2 && steps < 400) {
      if (mobile) await cdp.send("Input.synthesizeScrollGesture", { x: width / 2, y: 600, yDistance: -200, speed: 1600, gestureSourceType: "touch", preventFling: true });
      else { await page.mouse.wheel(0, 200); await page.waitForTimeout(60); }
      const y = await page.evaluate(() => scrollY);
      if (y <= prev) trapped++;
      prev = y; steps++;
    }
    res.scroll = { steps, trapped, reachedBottom: prev >= max - 2, max };
    // Back up by keyboard Home, then End: browser keys must still work.
    await page.keyboard.press("Home"); await page.waitForTimeout(400);
    const home = await page.evaluate(() => scrollY);
    await page.keyboard.press("End"); await page.waitForTimeout(600);
    const end = await page.evaluate(() => scrollY);
    res.keys = { home, end, max };

    // M2 flick: from mid page a hard fast scroll, then hands off.
    await page.evaluate((m) => scrollTo(0, m * 0.45), max); await page.waitForTimeout(2500);
    if (mobile) await cdp.send("Input.synthesizeScrollGesture", { x: width / 2, y: 700, yDistance: -500, speed: 5000, gestureSourceType: "touch", preventFling: true });
    else for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(16); }
    const stopY = await page.evaluate(() => scrollY);
    const swing = [];
    for (let i = 0; i < 16; i++) { swing.push(await page.evaluate(() => window.__worldDebug.swingDeg)); await page.waitForTimeout(250); }
    res.flick = { stopY, yAfter: await page.evaluate(() => scrollY), swingDegEvery250ms: swing };

    // Reversibility: same scrollY, same frame.
    // Compared on camera state, not pixels: the springs legitimately carry
    // history (that is M2), the camera must not.
    const shotAt = async (y) => { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(1200); return JSON.stringify(await page.evaluate(() => window.__worldDebug.cam)); };
    const a = await shotAt(Math.round(max * 0.6));
    await shotAt(Math.round(max * 0.2));
    const b = await shotAt(Math.round(max * 0.6));
    res.reversible = a === b;

    for (const pct of [0, 25, 50, 75, 100]) {
      await page.evaluate((v) => scrollTo(0, v), Math.round((max * pct) / 100));
      await page.waitForTimeout(3500);
      await page.screenshot({ path: join(OUT, `w${width}-p${pct}.png`) });
    }
    res.overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  }
  res.marks = await page.evaluate(() => performance.getEntriesByType("mark").filter((m) => m.name.startsWith("world:")).map((m) => m.name + "@" + Math.round(m.startTime)));
  res.longTasks = await page.evaluate(() => window.__longAt);
  const dbg = await page.evaluate(() => ({ ...window.__worldDebug, ctxCount: window.__ctx, canvases: document.querySelectorAll("canvas").length, long: window.__long, cls: document.documentElement.className }));
  res.debug = { mode: dbg.mode, reason: dbg.reason, dpr: dbg.dpr, frameP95: dbg.frameP95, frames: dbg.frames, room: dbg.room, cls: dbg.cls };
  res.webglContexts = dbg.ctxCount;
  res.canvases = dbg.canvases;
  res.longTaskMax = dbg.long.length ? Math.max(...dbg.long) : 0;
  res.longTaskTotal = dbg.long.reduce((a, b) => a + b, 0);
  res.longTaskCount = dbg.long.length;
  res.consoleErrors = errors;
  await browser.close();
  return res;
}

const results = [];
for (const [w, o] of [
  [390, { throttle: 4 }],
  [1280, {}],
  [390, { slow: 60 }],
  [1280, { reduced: true }],
]) {
  try { results.push(await run(w, o)); } catch (e) { results.push({ width: w, opts: o, error: String(e).slice(0, 300) }); }
  console.log(JSON.stringify(results[results.length - 1]));
}
writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2));
