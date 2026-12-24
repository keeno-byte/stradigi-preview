#!/usr/bin/env node
// w8 proof batch: ONE browser, one width at a time, closed at the end.
//   node proof/w8/run.mjs <base-url> <tasks csv: frames,read,stations,perf> [tag]
// frames   : 40 scroll positions per width, canvas only, not-blank + no-streak metrics
// read     : 8 positions per width with the page on top (what a visitor sees)
// stations : canvas-only frames at the six station rests (+ hero, street) for the contact sheet
// perf     : 390 phone, 4x CPU throttle: frame p95 + longest task from load through a full scroll
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const sharp = require("sharp");
const OUT = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [base, tasksCsv, tagArg] = process.argv.slice(2);
const TASKS = new Set((tasksCsv || "frames").split(","));
const TAG = tagArg || "r";
const SHOTS = join(OUT, "shots");
mkdirSync(SHOTS, { recursive: true });
const result = { base, tag: TAG, at: new Date().toISOString() };

// Thresholds (central 60 % of the frame, luminance 0..1). Calibrated on
// w7's 16 Cycles stills: the darkest (station 6 at 1280) has mean .084 and
// std .104 there, so a frame under ~a third of that is a blank wall.
const MIN_MEAN = 0.03, MIN_STD = 0.03;
// gx/gy: mean |horizontal step| over mean |vertical step|. The stills sit
// 0.37 (the star sign's stripes at 390) to 1.02; r2's streak frame (pair
// 022) is rows of near-constant colour, i.e. gx << gy.
const MIN_GXGY = 0.25;

async function metrics(buf, clipPx) {
  const img = sharp(buf);
  const { width, height } = await img.metadata();
  const h = Math.max(1, height - (clipPx || 0));
  const x0 = Math.round(width * 0.2), y0 = Math.round(h * 0.2);
  const w = Math.round(width * 0.6), hh = Math.round(h * 0.6);
  const { data, info } = await sharp(buf).extract({ left: x0, top: y0, width: w, height: hh }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, C = info.channels;
  const L = new Float32Array(W * H);
  let sum = 0;
  for (let i = 0; i < W * H; i++) { const v = (0.2126 * data[i * C] + 0.7152 * data[i * C + 1] + 0.0722 * data[i * C + 2]) / 255; L[i] = v; sum += v; }
  const mean = sum / (W * H);
  let vs = 0, gx = 0, gy = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = L[y * W + x]; vs += (v - mean) ** 2;
    if (x + 1 < W) gx += Math.abs(L[y * W + x + 1] - v);
    if (y + 1 < H) gy += Math.abs(L[(y + 1) * W + x] - v);
  }
  const std = Math.sqrt(vs / (W * H));
  const ratio = gx / Math.max(1e-6, gy);
  const blank = mean < MIN_MEAN || std < MIN_STD;
  const streak = ratio < MIN_GXGY;
  return { mean: +mean.toFixed(4), std: +std.toFixed(4), gxgy: +ratio.toFixed(3), blank, streak };
}

const CANVAS_ONLY = `body > *:not(#world) { visibility: hidden !important; } #world-veil { display: none !important; }`;

async function openPage(browser, width) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 800 }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const logs = [], reqs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => logs.push("pageerror: " + e.message));
  page.on("request", (r) => reqs.push({ t: Date.now(), url: r.url() }));
  return { ctx, page, logs, reqs, mobile };
}

async function boot(page) {
  await page.goto(base + "/index.html", { waitUntil: "load" });
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => performance.getEntriesByType("resource").map((e) => e.name).filter((n) => /three|GLTF|\.glb|lightmap|shop-cameras/.test(n)));
  await page.mouse.wheel(0, 10);
  await page.waitForFunction(() => window.__worldDebug && ((window.__worldDebug.frames > 0) || window.__worldDebug.mode === "no-world"), null, { timeout: 30000 }).catch(() => {});
  return before;
}

async function settle(page) {
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60)))));
}

const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"], executablePath: CHROME });
try {
  for (const width of [1280, 390]) {
    if (!(TASKS.has("frames") || TASKS.has("read") || TASKS.has("stations"))) break;
    const { ctx, page, logs } = await openPage(browser, width);
    const before = await boot(page);
    const d0 = await page.evaluate(() => JSON.parse(JSON.stringify(window.__worldDebug)));
    const R = (result["w" + width] = { heavyBeforeScroll: before, mode: d0.mode, reason: d0.reason, tier: d0.tier, textureBytes: d0.textureBytes, lightmaps: d0.lightmaps, steps: d0.steps, marks: d0.marks });
    const geo = await page.evaluate(() => {
      const top = (el) => el.getBoundingClientRect().top + scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      const foot = document.querySelector(".site-footer");
      const st = {};
      for (let n = 1; n <= 6; n++) { const el = document.querySelector('[data-station="' + n + '"]'); if (el) st["s" + n] = Math.round(top(el)); }
      const street = document.querySelector("section.street");
      return { max, ih: innerHeight, footTop: foot ? Math.round(top(foot)) : max + innerHeight, st, street: street ? Math.round(top(street)) : null };
    });
    R.geo = geo;
    const scrollTo = async (y) => { await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), Math.round(y)); await settle(page); };

    if (TASKS.has("stations")) {
      await page.addStyleTag({ content: CANVAS_ONLY }).then((h) => h.evaluate((n) => n.setAttribute("data-w8", "canvas-only")));
      R.stations = [];
      const marks = (await page.evaluate(() => window.__worldDebug.marks)) || [];
      const names = ["hero", "s1", "s2", "s3", "s4", "s5", "s6", "up1", "up2", "over", "street"];
      for (let i = 0; i < names.length; i++) {
        await scrollTo(marks[i] * geo.max);
        // A second settle: the springs keep the loop alive for a beat.
        await page.waitForTimeout(250);
        const file = `${TAG}-st-${width}-${names[i]}.png`;
        await page.screenshot({ path: join(SHOTS, file) });
        const d = await page.evaluate(() => ({ key: window.__worldDebug.key, cam: window.__worldDebug.cam, on: window.__worldDebug.on, s: window.__worldDebug.s, sScale: window.__worldDebug.sScale, plate: window.__worldDebug.plate }));
        R.stations.push({ name: names[i], file, ...d });
      }
      await page.evaluate(() => document.querySelector("style[data-w8]").remove());
    }

    if (TASKS.has("frames")) {
      await page.addStyleTag({ content: CANVAS_ONLY }).then((h) => h.evaluate((n) => n.setAttribute("data-w8", "canvas-only")));
      // 32 positions through the moving part (hero to street landing), 8
      // over the parked street, stopping a screen short of the footer.
      const marks = (await page.evaluate(() => window.__worldDebug.marks)) || [0, 1];
      const streetY = marks[marks.length - 1] * geo.max;
      const endY = Math.min(geo.max, geo.footTop - geo.ih * 1.05);
      const ys = [];
      for (let i = 0; i < 32; i++) ys.push((streetY * i) / 31);
      for (let i = 1; i <= 8; i++) ys.push(streetY + ((endY - streetY) * i) / 8);
      R.frames = [];
      for (const [i, y] of ys.entries()) {
        await scrollTo(y);
        const d = await page.evaluate(() => ({ key: window.__worldDebug.key, clip: window.__worldDebug.clip, frames: window.__worldDebug.frames }));
        const buf = await page.screenshot();
        const m = await metrics(buf, Math.round(d.clip * (width < 768 ? 3 : 1)));
        const rec = { i, y: Math.round(y), key: d.key, ...m };
        if (m.blank || m.streak) { rec.file = `${TAG}-fail-${width}-${i}.png`; writeFileSync(join(SHOTS, rec.file), buf); }
        else if (i % 4 === 0) { rec.file = `${TAG}-fr-${width}-${i}.png`; await sharp(buf).resize({ width: 320 }).toFile(join(SHOTS, rec.file)); }
        R.frames.push(rec);
      }
      R.frameFails = R.frames.filter((f) => f.blank || f.streak).map((f) => ({ i: f.i, y: f.y, key: f.key, mean: f.mean, std: f.std, gxgy: f.gxgy }));
      await page.evaluate(() => document.querySelector("style[data-w8]").remove());
    }

    if (TASKS.has("read")) {
      // 8 positions a visitor would stop at, page on top.
      const P = [["top", 0], ["s1", geo.st.s1], ["s2", geo.st.s2], ["s3", geo.st.s3], ["s5", geo.st.s5], ["s6", geo.st.s6], ["pull", geo.st.s6 + geo.ih * 1.2], ["street", geo.street != null ? geo.street + geo.ih * 0.6 : geo.max * 0.85]];
      R.read = [];
      for (const [n, y] of P) {
        await scrollTo(y);
        await page.waitForTimeout(200);
        const file = `${TAG}-read-${width}-${n}.png`;
        await page.screenshot({ path: join(SHOTS, file) });
        R.read.push({ n, y: Math.round(y), file });
      }
    }
    const dEnd = await page.evaluate(() => ({ mode: window.__worldDebug.mode, reason: window.__worldDebug.reason, contexts: window.__worldDebug.contexts, frames: window.__worldDebug.frames, canvases: document.querySelectorAll("canvas").length }));
    R.end = dEnd;
    R.logs = logs;
    await ctx.close();
  }

  if (TASKS.has("perf")) {
    const { ctx, page, logs } = await openPage(browser, 390);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.addInitScript(() => {
      window.__lt = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push({ s: Math.round(e.startTime), d: Math.round(e.duration) }))).observe({ type: "longtask", buffered: true });
      window.__ft = [];
      let last = 0;
      const tick = (t) => { if (last && window.__rec) window.__ft.push(t - last); last = t; requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
    await page.goto(base + "/index.html", { waitUntil: "load" });
    await page.waitForTimeout(500);
    await page.mouse.wheel(0, 10);
    await page.waitForFunction(() => window.__worldDebug && (window.__worldDebug.frames > 0 || window.__worldDebug.mode === "no-world"), null, { timeout: 60000 }).catch(() => {});
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await page.evaluate(() => { window.__rec = true; });
    // ~600 px/s reading scroll through the whole page, in 60 px steps.
    for (let y = 0; y < max; y += 60) { await page.mouse.wheel(0, 60); await page.waitForTimeout(100); }
    await page.evaluate(() => { window.__rec = false; });
    const out = await page.evaluate(() => ({ lt: window.__lt, ft: window.__ft, dbg: JSON.parse(JSON.stringify(window.__worldDebug)) }));
    const ft = out.ft.slice().sort((a, b) => a - b);
    result.perf = {
      cpu: "4x",
      frames: ft.length,
      p95: ft.length ? +ft[Math.floor(ft.length * 0.95)].toFixed(1) : null,
      worldP95: out.dbg.frameP95,
      longest: out.lt.reduce((m, e) => Math.max(m, e.d), 0),
      over100: out.lt.filter((e) => e.d > 100),
      longtasks: out.lt.length,
      mode: out.dbg.mode, reason: out.dbg.reason, dpr: out.dbg.dpr, textureBytes: out.dbg.textureBytes, steps: out.dbg.steps,
      logs,
    };
    await ctx.close();
  }
} finally {
  await browser.close();
}
writeFileSync(join(OUT, `${TAG}.json`), JSON.stringify(result, null, 1));
const sum = (w) => result[w] ? `${w}: mode=${result[w].mode} ${result[w].reason || ""} tex=${result[w].textureBytes} fails=${(result[w].frameFails || []).length} logs=${result[w].logs.length} heavyBefore=${result[w].heavyBeforeScroll.length}` : "";
console.log("ok", TAG, sum("w1280"), "|", sum("w390"), result.perf ? `| perf p95=${result.perf.p95} longest=${result.perf.longest} over100=${result.perf.over100.length}` : "");
