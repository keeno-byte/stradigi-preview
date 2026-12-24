// Dev shots. usage: node shot.mjs <out> <width> <spec,...>   spec = top | sel@p (p = 0..1 through the section's sticky range) | end | y=<px>
// One browser, closed at the end.
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [OUT, WS, SPECS, MODE = ""] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const w = +WS, mobile = w < 500, H = mobile ? 844 : w < 1000 ? 1024 : w > 1600 ? 1080 : 800;
const b = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"], executablePath: CHROME });
const ctx = await b.newContext({ viewport: { width: w, height: H }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: MODE === "rm" ? "reduce" : "no-preference", javaScriptEnabled: MODE !== "nojs" });
const page = await ctx.newPage(); const errors = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
page.on("pageerror", (e) => errors.push("pageerror " + e.message));
page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url()); });
await page.goto("http://127.0.0.1:8811/index.html" + (process.env.Q || ""), { waitUntil: "load" }); await page.waitForTimeout(1200);
for (const s of SPECS.split(",")) {
  let y = 0;
  if (s === "end") y = await page.evaluate(() => document.documentElement.scrollHeight);
  else if (s.startsWith("y=")) y = +s.slice(2);
  else if (s.includes("@")) { const [sel, p] = s.split("@"); y = await page.evaluate(([sel, p]) => { const e = document.querySelector(sel); const t = e.getBoundingClientRect().top + scrollY; const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60; const st = e.querySelector(".station-stage"); const span = e.offsetHeight - (st ? st.offsetHeight : innerHeight); return t - hh + span * p; }, [sel, +p]); }
  await page.evaluate((y) => { window.scrollTo({ top: y - 40, behavior: "instant" }); }, y); await page.waitForTimeout(150);
  await page.evaluate((y) => { window.scrollTo({ top: y, behavior: "instant" }); }, y); await page.waitForTimeout(900);
  if (process.env.DBG) console.log(s, JSON.stringify(await page.evaluate(() => [...document.querySelectorAll(".station")].map((e) => { const r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return null; return { id: e.id, y: scrollY, sec: Math.round(r.top), stage: Math.round(e.querySelector(".station-stage").getBoundingClientRect().top), o: getComputedStyle(e.querySelector(".station-copy")).opacity }; }).filter(Boolean))));
  await page.screenshot({ path: `${OUT}/${w}-${s.replace(/[^a-z0-9@.=-]/gi, "_")}${MODE ? "-" + MODE : ""}.png` });
}
console.log(JSON.stringify({ errors }));
await b.close();
