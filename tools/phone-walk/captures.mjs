#!/usr/bin/env node
// Full-page captures plus hero pin stills, for the blind taste critic and the seam walk.
//   node tools/phone-walk/captures.mjs --url http://localhost:8791/index.html --out DIR [--engine chromium]
// Mobile = iPhone-like (DPR 3, touch) at 320, 390, 440; desktop at 1440 and 1920 (DPR 1).
// Hero stills at 0, 25, 50, 75, 100 percent of the 1900 px pin at 390 and 1440.
// Headless, never prompts, exits 0 even when a capture fails (the failure is logged to captures.log.json).
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => {
  if (v.startsWith("--")) a.push([v.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"]);
  return a;
}, []));
if (!args.url || !args.out) { console.log("usage: captures.mjs --url URL --out DIR [--engine chromium|webkit]"); process.exit(0); }
const OUT = resolve(args.out);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];

const SIZES = [
  { name: "m320", width: 320, height: 568, mobile: true },
  { name: "m390", width: 390, height: 844, mobile: true },
  { name: "m440", width: 440, height: 956, mobile: true },
  { name: "d1440", width: 1440, height: 900, mobile: false },
  { name: "d1920", width: 1920, height: 1080, mobile: false },
];
const PIN_PX = 1900; // data-travel on the hero canvas (index.html:348)
const HERO_AT = [0, 25, 50, 75, 100];

async function loadPlaywright() {
  for (const t of ["playwright", join(process.env.HOME || "", "2ndPrime-OS/node_modules/playwright/index.mjs")]) {
    try { return await import(t); } catch { /* next */ }
  }
  throw new Error("playwright not importable; run via npx -p playwright@1.66 node ...");
}

async function ready(page) {
  await page.goto(args.url, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("veil-done"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await sleep(2500); // settle rule: 6 s total before calling a state a defect; frames decode here
}
async function scrollTo(page, y) {
  await page.evaluate((yy) => { if (window.lenis && window.lenis.scrollTo) window.lenis.scrollTo(yy, { immediate: true, force: true }); else window.scrollTo(0, yy); }, y);
  await sleep(1500);
}

(async () => {
  const pw = await loadPlaywright();
  const browser = await pw[args.engine || "chromium"].launch({ headless: true });
  for (const s of SIZES) {
    const context = await browser.newContext({
      viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.mobile ? 3 : 1,
      isMobile: s.mobile, hasTouch: s.mobile,
    });
    const page = await context.newPage();
    try {
      await ready(page);
      const iw = await page.evaluate(() => window.innerWidth);
      if (iw !== s.width) log.push({ size: s.name, warn: `innerWidth ${iw} != ${s.width}` });
      // Walk the page once so scroll-scrubbed entrances have played before the full-page shot.
      const h = await page.evaluate(() => document.scrollingElement.scrollHeight);
      for (let y = 0; y < h; y += s.height) { await scrollTo(page, y); }
      await scrollTo(page, 0);
      await page.screenshot({ path: join(OUT, `full-${s.name}.png`), fullPage: true });
      log.push({ size: s.name, shot: `full-${s.name}.png`, scrollHeight: h });
      if (s.name === "m390" || s.name === "d1440") {
        for (const p of HERO_AT) {
          await scrollTo(page, Math.round((PIN_PX * p) / 100));
          const f = `hero-${s.name}-${String(p).padStart(3, "0")}.png`;
          await page.screenshot({ path: join(OUT, f) });
          log.push({ size: s.name, shot: f, heroPercent: p, scrollY: await page.evaluate(() => Math.round(window.scrollY)) });
        }
      }
    } catch (e) { log.push({ size: s.name, error: String(e.message).split("\n")[0] }); }
    await context.close().catch(() => {});
  }
  await browser.close().catch(() => {});
  writeFileSync(join(OUT, "captures.log.json"), JSON.stringify(log, null, 1));
  console.log(`captures: ${log.filter((l) => l.shot).length} shots, ${log.filter((l) => l.error).length} errors -> ${OUT}`);
})().catch((e) => console.log(`captures crashed: ${e.message}`)).finally(() => process.exit(0));
