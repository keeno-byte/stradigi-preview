import { createRequire } from "node:module";
import { writeFileSync, mkdirSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { extname } from "node:path";
const require = createRequire(process.cwd() + "/package.json");
const { chromium } = require("playwright");
const SITE = process.argv[2], OUT = process.argv[3], MODE = process.argv[4] || "full"; mkdirSync(OUT, { recursive: true }); mkdirSync(join(OUT,"hero"),{recursive:true}); mkdirSync(join(OUT,"secpos"),{recursive:true}); mkdirSync(join(OUT,"early"),{recursive:true}); mkdirSync(join(OUT,"st"),{recursive:true});
const CHROME = undefined;
const MIME = { ".html":"text/html", ".js":"text/javascript", ".mjs":"text/javascript", ".css":"text/css", ".webp":"image/webp", ".png":"image/png", ".jpg":"image/jpeg", ".svg":"image/svg+xml", ".glb":"model/gltf-binary", ".json":"application/json", ".woff2":"font/woff2", ".mp4":"video/mp4", ".ico":"image/x-icon" };
const srv = createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(SITE, p); if (!existsSync(f) || statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream" }); r.end(readFileSync(f)); });
await new Promise((o) => srv.listen(0, "127.0.0.1", o)); const BASE = "http://127.0.0.1:" + srv.address().port;
const ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
const INIT = () => { window.__ctx = 0; const o = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { const h = this.__gl; const c = o.call(this, t, ...r); if (c && /webgl/.test(t) && !h) { this.__gl = true; window.__ctx++; } return c; };
  window.__long = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(Math.round(e.duration)))).observe({ entryTypes: ["longtask"] }); } catch (e) {}
  window.__cls = 0; window.__shifts = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!e.hadRecentInput) { window.__cls += e.value; window.__shifts.push([Math.round(e.startTime), +e.value.toFixed(4)]); } })).observe({ type: "layout-shift", buffered: true }); } catch (e) {}
  window.__frames = []; let last = 0; const tick = (t) => { if (last) window.__frames.push(t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
const results = [];
async function run(width, mobile, tag, opts = {}) {
  const b = await chromium.launch({ args: ARGS, executablePath: CHROME });
  const ctx = await b.newContext({ viewport: { width, height: opts.height || (mobile ? 844 : 800) }, deviceScaleFactor: mobile ? 3 : 1, isMobile: mobile, hasTouch: mobile, reducedMotion: opts.reduced ? "reduce" : "no-preference", javaScriptEnabled: !opts.nojs });
  const page = await ctx.newPage(); if (!opts.nojs) await page.addInitScript(INIT);
  const errors = [], reqs = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); }); page.on("pageerror", (e) => errors.push("pageerror " + e.message));
  page.on("request", (r) => reqs.push({ t: Date.now(), u: r.url() })); page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + " " + r.url().replace(BASE, "")); });
  const cdp = await ctx.newCDPSession(page); const res = { tag, width, opts, errors };
  const t0 = Date.now(); await page.goto(BASE + "/index.html", { waitUntil: "load" });
  if (opts.nojs) { await page.screenshot({ path: join(OUT, `${tag}-top.png`) }); await page.screenshot({ path: join(OUT, `${tag}-full.png`), fullPage: true }); res.overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); await b.close(); return res; }
  if (opts.early) { for (let i = 0; i < 10; i++) { await page.screenshot({ path: join(OUT, i===0?`hero/first-frame-${width}.png`:`early/${tag}-${String(i * 150).padStart(4, "0")}.png`) }); await page.waitForTimeout(100); } }
  await page.waitForTimeout(2500);
  res.heavyBeforeScroll = reqs.filter((r) => /three|\.glb|frames\/|world\.js/i.test(r.u)).map((r) => r.u.replace(BASE, ""));
  res.reqsBeforeScroll = reqs.length;
  if (opts.reduced) { await page.mouse.wheel(0, 300); await page.waitForTimeout(1500); res.heavyAfterWheelReduced = reqs.filter((r) => /three|\.glb|world\.js/i.test(r.u)).length; res.glHtml = await page.evaluate(() => document.documentElement.className); await page.screenshot({ path: join(OUT, `${tag}-rm-top.png`) });
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight / 2)); await page.waitForTimeout(800); await page.screenshot({ path: join(OUT, `${tag}-rm-mid.png`) }); await b.close(); return res; }
  if (MODE === "stills") opts.throttle = 0;
  if (opts.throttle) await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.throttle });
  const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight); res.max = max;
  let fbTouch = 0; const step = async (d) => { if (mobile) { const y0 = await page.evaluate(() => scrollY); await cdp.send("Input.synthesizeScrollGesture", { x: width / 2, y: 600, yDistance: -d, speed: 1600, gestureSourceType: "touch", preventFling: true }); await page.waitForTimeout(90); const y1 = await page.evaluate(() => scrollY); if (y1 <= y0) { fbTouch++; await page.mouse.move(width / 2, 300); await page.mouse.wheel(0, d); await page.waitForTimeout(90); } } else { await page.mouse.move(width / 2, 300); await page.mouse.wheel(0, d); await page.waitForTimeout(60); } };
  await page.evaluate(() => { window.__frames.length = 0; });
  let prev = 0, trapped = 0, steps = 0;
  while (MODE === "full" && prev < max - 2 && steps < 500) { await step(200); const y = await page.evaluate(() => scrollY); if (y <= prev) trapped++; prev = y; steps++; }
  res.input = { steps, trapped, reachedBottom: prev >= max - 2, touchFallbackToWheel: fbTouch };
  const fr = await page.evaluate(() => window.__frames.slice().sort((a, b) => a - b)); res.frameP95 = Math.round(fr[Math.floor(fr.length * 0.95)] || 0); res.frameCount = fr.length;
  res.long = await page.evaluate(() => window.__long); res.longMax = Math.max(0, ...res.long); res.longTotal = res.long.reduce((a, b) => a + b, 0);
  res.keys = {}; if (MODE === "full") { await page.keyboard.press("Home"); await page.waitForTimeout(800); res.keys.home = await page.evaluate(() => scrollY);
  await page.keyboard.press("Space"); await page.waitForTimeout(800); res.keys.space = await page.evaluate(() => scrollY);
  await page.keyboard.press("End"); await page.waitForTimeout(1200); res.keys.end = await page.evaluate(() => scrollY); res.keys.max = max; }
  for (const p of [0, 10, 25, 40, 55, 70, 85, 100]) { await page.evaluate((v) => scrollTo({top:v,behavior:"instant"}), Math.round(max * p / 100)); await page.waitForTimeout(2200); await page.screenshot({ path: join(OUT, `hero/f${String(p).padStart(3,"0")}-${width}.png`) }); }
  const sp = await page.evaluate(() => { const ih = innerHeight, top = (e) => e.getBoundingClientRect().top + scrollY; const o = {};
    const f = document.querySelector("#flight"); let a, b, kind;
    if (f) { a = top(f); b = top(f) + f.offsetHeight - ih; kind = "flight"; }
    else { const s1 = document.querySelector('section.station[data-station="1"]'), s6 = document.querySelector('section.station[data-station="6"]'); const hw = document.querySelector("#how-it-works"); const g = document.querySelector("#glass");
      if (s1 && s6) { a = top(s1); b = top(s6) + s6.offsetHeight - ih; kind = "stations"; } else { a = (g ? top(g) + g.offsetHeight : ih); b = (hw ? top(hw) : document.documentElement.scrollHeight / 2) - ih; kind = "between-hero-and-how"; } }
    o.kind = kind; o.range = [Math.round(a), Math.round(b)];
    const h = document.querySelector("#how-it-works"); o.street = h ? top(h) - ih * 0.25 : null; const c = document.querySelector("#contact"); o.closing = c ? top(c) - ih * 0.1 : null; return o; });
  res.sections = sp;
  for (let k = 0; k < 12; k++) { const y = Math.round(Math.min(sp.range[0] + (sp.range[1] - sp.range[0]) * k / 11, max)); await page.evaluate((y) => scrollTo({top:y,behavior:"instant"}), y); await page.waitForTimeout(1800); await page.screenshot({ path: join(OUT, `st/fl${String(k).padStart(2,"0")}-${width}.png`) }); }
  for (const k of ["street", "closing"]) { if (sp[k] == null) continue; await page.evaluate((y) => scrollTo({top:y,behavior:"instant"}), Math.round(Math.min(sp[k], max))); await page.waitForTimeout(1800); await page.screenshot({ path: join(OUT, `st/${k}-${width}.png`) }); }
  await page.evaluate(() => scrollTo({top:0,behavior:"instant"})); await page.waitForTimeout(1500); await page.screenshot({ path: join(OUT, `full-${width}.png`), fullPage: true });
  res.gl = await page.evaluate(() => ({ ctx: window.__ctx, canvases: document.querySelectorAll("canvas").length, cls: document.documentElement.className, dbg: window.__worldDebug ? { mode: window.__worldDebug.mode, reason: window.__worldDebug.reason, dpr: window.__worldDebug.dpr, p95: window.__worldDebug.frameP95 } : null }));
  res.cls = await page.evaluate(() => ({ total: +window.__cls.toFixed(4), shifts: window.__shifts.slice(0, 12) })); res.flight = await page.evaluate(() => window.__flight ? { cached: window.__flight.cached(), frame: window.__flight.frame(), drawP95: (() => { const d = window.__flight.drawMs.slice().sort((a, b) => a - b); return d.length ? +d[Math.floor(d.length * 0.95)].toFixed(2) : null; })() } : null); res.heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
  res.overflowAtEnd = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  res.railVisible = await page.evaluate(() => { const r = document.querySelector(".rail, #rail, [data-rail], nav.stations"); if (!r) return "no rail element found"; const b = r.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), pos: getComputedStyle(r).position }; });
  await b.close(); return res;
}
const jobs = process.env.JOBS ? JSON.parse(process.env.JOBS) : MODE === "stills" ? [[390, true, "m390", {}], [1280, false, "d1280", {}]] : [[390, true, "m390", { throttle: 4, early: true }], [390, true, "m390p", {}], [1280, false, "d1280", { early: true }], [390, true, "m390-rm", { reduced: true }], [1280, false, "d1280-rm", { reduced: true }], [390, true, "m390-nojs", { nojs: true }], [1280, false, "d1280-nojs", { nojs: true }]];
for (const [w, m, t, o] of jobs) { try { results.push(await run(w, m, t, o)); } catch (e) { results.push({ tag: t, error: String(e).slice(0, 300) }); } console.log(JSON.stringify(results.at(-1)).slice(0, 1500)); writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2)); }
if (MODE === "stills") { srv.close(); process.exit(0); }
// overflow widths
const ov = {}; const b = await chromium.launch({ args: ARGS, executablePath: CHROME });
for (const w of [320, 360, 390, 430, 768, 1280, 1440, 1920]) { const p = await (await b.newContext({ viewport: { width: w, height: 800 } })).newPage(); await p.goto(BASE + "/index.html", { waitUntil: "load" }); await p.waitForTimeout(1500); await p.mouse.wheel(0, 400); await p.waitForTimeout(1500); ov[w] = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); }
await b.close(); results.push({ overflowByWidth: ov }); writeFileSync(join(OUT, "results.json"), JSON.stringify(results, null, 2)); console.log("overflow", JSON.stringify(ov)); srv.close();
