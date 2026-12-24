#!/usr/bin/env node
// Quick look: stills of the live room at given scroll fractions, both widths.
//   node proof/w5/shoot.mjs <url> <tag> [fractions csv]
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const OUT = dirname(fileURLToPath(import.meta.url));
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [url, tag, fr] = process.argv.slice(2);
const FR = (fr || "0,s1,s2,s4,s6").split(",");
const out = { url, shots: [] };
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"], executablePath: CHROME });
for (const width of [1280, 390]) {
  const mobile = width < 768;
  const ctx = await browser.newContext({ viewport: { width, height: mobile ? 844 : 800 }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage();
  const logs = [];
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") logs.push(m.type() + ": " + m.text()); });
  page.on("pageerror", (e) => logs.push("pageerror: " + e.message));
  await page.goto(url, { waitUntil: "load" });
  await page.mouse.wheel(0, 10);
  await page.waitForFunction(() => window.__worldDebug && (window.__worldDebug.frames > 0 || window.__worldDebug.mode === "no-world"), null, { timeout: 15000 }).catch(() => {});
  for (const f of FR) {
    // "sN" = the top of [data-station=N] (where its card is read); a number = fraction.
    await page.evaluate((f) => {
      if (/^s/.test(f)) { const el = document.querySelector('[data-station="' + f.slice(1) + '"]'); window.scrollTo(0, Math.round(el.getBoundingClientRect().top + scrollY)); }
      else window.scrollTo(0, Math.round(Number(f) * (document.documentElement.scrollHeight - innerHeight)));
    }, f);
    await page.waitForTimeout(900);
    const d = await page.evaluate(() => JSON.parse(JSON.stringify(window.__worldDebug)));
    const file = `${tag}-w${width}-${f}.png`;
    await page.screenshot({ path: join(OUT, file) });
    out.shots.push({ width, f, file, mode: d.mode, reason: d.reason, room: d.room, fade: d.fade, clip: d.clip, on: d.on, tex: d.textureBytes, lm: d.lightmaps, cam: d.cam });
  }
  out["logs" + width] = logs;
  await ctx.close();
}
await browser.close();
writeFileSync(join(OUT, `${tag}.json`), JSON.stringify(out, null, 1));
console.log("ok", tag);
