#!/usr/bin/env node
// R8 hero proof (copy of hero-r7a.mjs): stills at 0/10/25/34/50/58/75/100 for 1280, 1024, 1920 and 393,
// the first 1.5 s every 150 ms at 1280 and 390, pixels changing at rest in
// the 1280 hero (C11), and the smallest phone hero paragraph (C12).
//   node tools/phone-walk/hero-r7a.mjs --url http://localhost:PORT/index.html --out DIR
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => {
  if (v.startsWith("--")) a.push([v.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"]);
  return a;
}, []));
const OUT = resolve(args.out);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = [];
const SIZES = [
  { name: "d1280", width: 1280, height: 800 },
  { name: "d1024", width: 1024, height: 768 },
  { name: "d1920", width: 1920, height: 1080 },
  { name: "m393", width: 393, height: 852, mobile: true },
  { name: "r1280", width: 1280, height: 800, reduced: true },
];

async function loadPlaywright() {
  for (const t of ["playwright", join(process.env.HOME || "", "2ndPrime-OS/node_modules/playwright/index.mjs")]) {
    try { return await import(t); } catch { /* next */ }
  }
  throw new Error("playwright not importable");
}

// Count pixels that differ (any channel > 8) between two PNGs, and mean luma.
async function analyse(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = "data:image/png;base64," + s; });
    const px = async (s) => { const i = await load(s); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d"); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
    const A = await px(a);
    let luma = 0, max = 0;
    for (let k = 0; k < A.length; k += 4) { const l = 0.2126 * A[k] + 0.7152 * A[k + 1] + 0.0722 * A[k + 2]; luma += l; if (l > max) max = l; }
    const out = { meanLuma: +(luma / (A.length / 4) / 255).toFixed(3), maxLuma: +(max / 255).toFixed(3) };
    if (b) { const B = await px(b); let d = 0; for (let k = 0; k < A.length; k += 4) if (Math.abs(A[k] - B[k]) > 8 || Math.abs(A[k + 1] - B[k + 1]) > 8 || Math.abs(A[k + 2] - B[k + 2]) > 8) d++; out.changed = d; }
    return out;
  }, [a, b]);
}

async function heroScroll(page, p) {
  return page.evaluate((p) => {
    const st = window.ScrollTrigger && window.ScrollTrigger.getAll().find((t) => t.trigger && t.trigger.closest && t.trigger.closest("#journey"));
    const y = st ? st.start + p * (st.end - st.start) : 0;
    if (window.lenis) window.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
    return Math.round(y);
  }, p);
}

(async () => {
  const pw = await loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });
  // The judge's C11 timing (proof/run.mjs stillness): 1280x900, load +
  // networkidle + 500 ms, jump to 0, 1.5 s, two shots 500 ms apart.
  try {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const pg = await c.newPage();
    await pg.goto(args.url, { waitUntil: "load" });
    await pg.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
    await sleep(500);
    await pg.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await sleep(1500);
    const anims = await pg.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => (a.animationName || a.transitionProperty || "waapi") + "@" + ((a.effect && a.effect.target && (a.effect.target.className && a.effect.target.className.baseVal === undefined ? a.effect.target.className : a.effect.target.tagName)) || "")).slice(0, 12));
    const a = await pg.screenshot(); await sleep(500); const b = await pg.screenshot();
    log.push({ size: "judge1280x900", rest: (await analyse(pg, a.toString("base64"), b.toString("base64"))).changed, running: anims });
    await c.close();
  } catch (e) { log.push({ size: "judge1280x900", error: String(e.message).split("\n")[0] }); }
  for (const s of SIZES) {
    const ctxOpts = { viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.mobile ? 3 : 1, isMobile: !!s.mobile, hasTouch: !!s.mobile, reducedMotion: s.reduced ? "reduce" : "no-preference" };
    try {
      // First 1.5 s, every 150 ms (1280 and 390 only).
      if (s.name === "d1280" || s.name === "m393") {
        const c = await browser.newContext(ctxOpts);
        const pg = await c.newPage();
        const errs = [];
        // slow-4G (Lighthouse mobile profile): 150 ms RTT, 1.6 Mbps down, so the first paint is visible
        const cdp = await c.newCDPSession(pg);
        await cdp.send("Network.enable");
        await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
        pg.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
        pg.goto(args.url).catch(() => {});
        await pg.waitForSelector(".site-header", { state: "attached", timeout: 8000 }).catch(() => {});
        const t0 = Date.now();
        for (let k = 0; k <= 15; k++) {
          const at = k * 100; const w = t0 + at - Date.now(); if (w > 0) await sleep(w);
          const f = `first-${s.name}-${String(at).padStart(4, "0")}.png`;
          // CDP capture: page.screenshot waits for webfonts, which under
          // slow-4G hid the first second (r7a after1: 16 identical frames).
          const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
          const buf = Buffer.from(data, "base64"); writeFileSync(join(OUT, f), buf);
          log.push({ size: s.name, shot: f, ...(await analyse(pg, buf.toString("base64"))) });
        }
        log.push({ size: s.name, consoleErrors: errs.length, errs: errs.slice(0, 3) });
        await c.close();
      }
      const c = await browser.newContext(ctxOpts);
      const page = await c.newPage();
      const three = [];
      page.on("request", (r) => { if (/three/i.test(r.url())) three.push(r.url()); });
      await page.goto(args.url, { waitUntil: "load" });
      await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
      await sleep(3000);
      log.push({ size: s.name, threeBeforeScroll: three.length });
      log.push({ size: s.name, preScrollBytes: await page.evaluate(() => performance.getEntriesByType("resource").reduce((n, r) => n + (r.transferSize || r.encodedBodySize || 0), 0) + (performance.getEntriesByType("navigation")[0]?.transferSize || 0)) });
      if (s.mobile) log.push({ size: s.name, resources: await page.evaluate(() => performance.getEntriesByType("resource").map((r) => [r.name.replace(location.origin, ""), r.transferSize || r.encodedBodySize]).sort((a, b) => b[1] - a[1]).slice(0, 60)) });
      log.push({ size: s.name, overflowX: await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth) });
      if (s.name === "d1280") {
        const a = await page.screenshot(); await sleep(1500); const b = await page.screenshot();
        log.push({ size: s.name, restAt0: await analyse(page, a.toString("base64"), b.toString("base64")) });
      }
      if (s.mobile) {
        log.push({ size: s.name, heroFonts: await page.evaluate(() => [...document.querySelectorAll("#journey p, #journey li")].map((e) => [e.className || e.tagName, getComputedStyle(e).fontSize])) });
      }
      for (const p of (s.reduced ? [0] : [0, 10, 25, 34, 50, 58, 75, 100])) {
        await heroScroll(page, p / 100); await sleep(1600);
        const f = `hero-${s.name}-${String(p).padStart(3, "0")}.png`;
        const a = await page.screenshot({ path: join(OUT, f) });
        const entry = { size: s.name, shot: f };
        if (s.name === "d1280" && p === 100) { await sleep(1500); const b = await page.screenshot(); entry.restAt100 = (await analyse(page, a.toString("base64"), b.toString("base64"))).changed; }
        entry.film = await page.evaluate(() => { const f = document.querySelector("#journey .ss-film"); return f && f.style.transform; });
        log.push(entry);
      }
    } catch (e) { log.push({ size: s.name, error: String(e.message).split("\n")[0] }); }
  }
  await browser.close().catch(() => {});
  writeFileSync(join(OUT, "hero.log.json"), JSON.stringify(log, null, 1));
  console.log(`hero-r8: ${log.filter((l) => l.shot).length} shots, ${log.filter((l) => l.error).length} errors -> ${OUT}`);
})().catch((e) => console.log(`crashed: ${e.message}`)).finally(() => process.exit(0));
