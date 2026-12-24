// w13 shots. usage: node shot.mjs <siteDir> <out> <width> <spec,...> [mode]
// spec = top | f@p (p 0..1 through the flight's stuck range) | #id | end | y=<px>. One browser, closed at the end.
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { join, extname } from "node:path";
const require = createRequire("/Users/keenoarrington/twa-thanos/package.json");
const { chromium } = require("playwright");
const CHROME = "/Users/keenoarrington/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const [SITE, OUT, WS, SPECS, MODE = ""] = process.argv.slice(2); mkdirSync(OUT, { recursive: true });
const T = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".glb": "model/gltf-binary", ".ico": "image/x-icon" };
const srv = createServer((q, r) => { let p = join(SITE, decodeURIComponent(q.url.split("?")[0])); if (existsSync(p) && statSync(p).isDirectory()) p = join(p, "index.html"); if (!existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": T[extname(p)] || "application/octet-stream" }); r.end(readFileSync(p)); });
await new Promise((ok) => srv.listen(0, "127.0.0.1", ok)); const PORT = srv.address().port;
const w = +WS, mobile = w < 500, H = mobile ? 844 : w < 1000 ? 1024 : w > 1600 ? 1080 : 800;
const b = await chromium.launch({ executablePath: CHROME });
const ctx = await b.newContext({ viewport: { width: w, height: H }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: MODE === "rm" ? "reduce" : "no-preference", javaScriptEnabled: MODE !== "nojs" });
const page = await ctx.newPage(); const errors = []; const req = [];
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 160)); });
page.on("pageerror", (e) => errors.push("pageerror " + e.message));
page.on("request", (r) => req.push(r.url()));
page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url()); });
await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: "load" }); await page.waitForTimeout(1000);
const pre = req.filter((u) => /shop-flight|three|world/.test(u)).length;
const info = { pre, overflow: await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), H: await page.evaluate(() => document.documentElement.scrollHeight) };
for (const s of SPECS.split(",")) {
  let y = 0;
  if (s === "end") y = await page.evaluate(() => document.documentElement.scrollHeight);
  else if (s.startsWith("y=")) y = +s.slice(2);
  else if (s.startsWith("#")) y = await page.evaluate((s) => document.querySelector(s).getBoundingClientRect().top + scrollY - 68, s);
  else if (s.startsWith("f@")) y = await page.evaluate((p) => { const f = document.querySelector(".flight"); const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-h")) || 60; const st = f.querySelector(".flight-stage"); return f.getBoundingClientRect().top + scrollY - hh + (f.offsetHeight - (st.offsetHeight || 0)) * p; }, +s.slice(2));
  await page.evaluate((y) => window.scrollTo({ top: Math.max(0, y - 30), behavior: "instant" }), y); await page.waitForTimeout(120);
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), y);
  await page.waitForTimeout(1400);
  const st = await page.evaluate(() => { const f = document.querySelector(".flight"); return { y: Math.round(scrollY), hero: f && f.style.getPropertyValue("--hero-o"), copy: [...document.querySelectorAll(".flight .station")].map((a) => a.style.getPropertyValue("--copy-o") || "-").join(" ") }; });
  console.log(s, JSON.stringify(st));
  await page.screenshot({ path: `${OUT}/${w}-${s.replace(/[^a-z0-9@.=-]/gi, "_")}${MODE ? "-" + MODE : ""}.png` });
}
info.flightReq = req.filter((u) => /shop-flight-\d/.test(u)).length; info.errors = errors;
console.log(JSON.stringify(info));
await b.close(); srv.close();
