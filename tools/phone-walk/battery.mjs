#!/usr/bin/env node
// Finger-path battery (gesture SOP sections 3, 4, 9; FGL plan section 5).
// Replays tools/phone-walk/finger-paths.json UNCHANGED at 320 and 440 (all rows) and at
// 375/390/402/430 (starred rows), in chromium and webkit with touch, and measures finger
// travel against page travel. Fails are data: this script always exits 0.
//
//   node tools/phone-walk/battery.mjs --url http://localhost:8791/index.html --out DIR
//   optional: --engines chromium,webkit  --widths 320,440  --rows REGEX  --paths FILE
//
// Honest limits, written here because the numbers depend on them:
//  * chromium: real touch through CDP Input.dispatchTouchEvent. Ratios are touch measurements.
//  * webkit: Playwright's WebKit has no touch drag. Swipes are replayed as mouse-wheel
//    deltas, so ratio is recorded but pass is null and the note says EMULATED. Taps are real.
//    The real engine is the iOS Simulator walk.
//  * Page travel is read from window.scrollY while the finger is still down (that is the
//    one-to-one rule); the settled value after momentum is recorded in the note.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => {
  if (v.startsWith("--")) a.push([v.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"]);
  return a;
}, []));
if (!args.url || !args.out) { console.log("usage: battery.mjs --url URL --out DIR"); process.exit(0); }
const OUT = resolve(args.out);
const SHOTS = join(OUT, "shots");
mkdirSync(SHOTS, { recursive: true });
const rows = JSON.parse(readFileSync(resolve(args.paths || join(here, "finger-paths.json")), "utf8"))
  .filter((r) => !args.rows || new RegExp(args.rows).test(`${r.id} ${r.feature} ${r.gesture}`));
const ENGINES = (args.engines || "chromium,webkit").split(",");
const WIDTHS_ALL = (args.widths || "320,440").split(",").map(Number);
const WIDTHS_STAR = (args.widths || "375,390,402,430").split(",").map(Number);
const HEIGHT = { 320: 568, 375: 667, 390: 844, 402: 874, 430: 932, 440: 956 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// playwright 1.66 via npx; fall back to a sibling checkout's copy so a bare `node` run works.
async function loadPlaywright() {
  const tries = ["playwright", join(process.env.HOME || "", "2ndPrime-OS/node_modules/playwright/index.mjs")];
  for (const t of tries) { try { return await import(t); } catch { /* next */ } }
  throw new Error("playwright not importable; run via npx -p playwright@1.66 node ... or set NODE_PATH");
}

const INIT = () => {
  const fw = (window.__fw = { tmPrevent: 0, tmNonPassive: [], moves: 0, cancels: 0, errors: [] });
  const prevent = Event.prototype.preventDefault;
  Event.prototype.preventDefault = function () {
    if (this.type === "touchmove" && this.cancelable && !this.defaultPrevented) fw.tmPrevent++;
    return prevent.apply(this, arguments);
  };
  const add = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, opts) {
    if (type === "touchmove" || type === "touchstart") {
      const passive = opts && typeof opts === "object" ? opts.passive : false;
      if (passive !== true) fw.tmNonPassive.push(type + "@" + (this.tagName || this.constructor.name));
    }
    return add.call(this, type, fn, opts);
  };
  document.addEventListener("pointermove", (e) => { if (e.target && e.target.classList && e.target.classList.contains("mark3d-canvas")) fw.moves++; }, true);
  document.addEventListener("pointercancel", (e) => { if (e.target && e.target.classList && e.target.classList.contains("mark3d-canvas")) fw.cancels++; }, true);
  window.addEventListener("error", (e) => fw.errors.push(String(e.message)));
};

const results = [];
function flush() { writeFileSync(join(OUT, "battery-results.json"), JSON.stringify(results, null, 1)); }
function record(r) { results.push(r); if (results.length % 20 === 0) flush(); }

async function ready(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("veil-done"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await sleep(1500); // settle rule: let frames decode and pins refresh before measuring
}

async function scrollTo(page, y) {
  await page.evaluate((yy) => {
    if (window.lenis && window.lenis.scrollTo) window.lenis.scrollTo(yy, { immediate: true, force: true });
    else window.scrollTo(0, yy);
  }, y);
  await sleep(700);
}

async function applySetup(page, s) {
  if (!s) return;
  await scrollTo(page, 0);
  const y = await page.evaluate((s) => {
    const vh = window.innerHeight;
    if (s.scrollY === "max") return document.scrollingElement.scrollHeight - vh;
    if (typeof s.scrollY === "number") return s.scrollY;
    const el = s.target === "body" ? null : document.querySelector(s.target);
    let top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
    let tr = s.travel === undefined ? 0 : typeof s.travel === "string" ? parseFloat(s.travel) * vh : s.travel;
    return Math.max(0, Math.round(top + tr * (s.frac || 0) + (s.offsetVh || 0) * vh));
  }, s);
  await scrollTo(page, y);
}

async function resolveStart(page, spec, path, size) {
  let x, y, startOn = "point";
  if (spec && typeof spec === "object") { x = spec.fx * size.w; y = spec.fy * size.h; }
  else {
    const r = await page.evaluate((sel) => {
      const el = document.querySelector(sel); if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2, top: b.top, bottom: b.bottom, left: b.left, right: b.right };
    }, spec);
    if (!r) return { missing: true };
    x = Math.min(Math.max(r.x, Math.max(r.left, 2)), Math.min(r.right, size.w - 2));
    y = Math.min(Math.max(r.y, Math.max(r.top, 8)), Math.min(r.bottom, size.h - 8));
  }
  // Shift the start so the whole finger path stays on screen; the move is recorded.
  let cx = 0, cy = 0, minX = 0, maxX = 0, minY = 0, maxY = 0;
  for (const p of path) { cx += p.dx; cy += p.dy; minX = Math.min(minX, cx); maxX = Math.max(maxX, cx); minY = Math.min(minY, cy); maxY = Math.max(maxY, cy); }
  let shifted = false;
  if (y + minY < 6) { y = 6 - minY; shifted = true; }
  if (y + maxY > size.h - 6) { y = size.h - 6 - maxY; shifted = true; }
  if (x + minX < 1) { x = 1 - minX; shifted = true; }
  if (x + maxX > size.w - 1) { x = size.w - 1 - maxX; shifted = true; }
  startOn = await page.evaluate(([px, py]) => { const e = document.elementFromPoint(px, py); return e ? e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.split(" ")[0] : "") : "none"; }, [x, y]);
  return { x, y, shifted, startOn };
}

const snap = (page) => page.evaluate(() => ({
  sy: window.scrollY, sx: window.scrollX, iw: window.innerWidth, sw: document.documentElement.scrollWidth,
  row: (document.querySelector(".testimonial-row") || {}).scrollLeft || 0,
  moves: window.__fw ? window.__fw.moves : 0, cancels: window.__fw ? window.__fw.cancels : 0,
  exp: (document.querySelector(".nav-toggle") || { getAttribute: () => null }).getAttribute("aria-expanded"),
  url: location.pathname,
}));

async function touchDrag(page, client, engine, st, path, hold) {
  const samples = [];
  if (engine === "chromium") {
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: st.x, y: st.y }] });
    let x = st.x, y = st.y, last = (await snap(page)).sy;
    for (const p of path) {
      await sleep(p.dtMs); x += p.dx; y += p.dy;
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
      const s = await page.evaluate(() => window.scrollY);
      samples.push({ d: s - last, f: Math.abs(p.dy) }); last = s;
    }
    if (hold) await sleep(hold);
    const atRelease = await snap(page);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    return { atRelease, samples };
  }
  // webkit: wheel emulation, not touch (see header)
  await page.mouse.move(st.x, st.y);
  let last = (await snap(page)).sy;
  for (const p of path) {
    await sleep(p.dtMs);
    await page.mouse.wheel(-p.dx, -p.dy);
    const s = await page.evaluate(() => window.scrollY);
    samples.push({ d: s - last, f: Math.abs(p.dy) }); last = s;
  }
  return { atRelease: await snap(page), samples };
}

async function tap(page, client, engine, st, hold) {
  if (engine === "chromium") {
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: st.x, y: st.y }] });
    await sleep(hold || 50);
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else if (hold) { await page.mouse.move(st.x, st.y); await page.mouse.down(); await sleep(hold); await page.mouse.up(); }
  else await page.touchscreen.tap(st.x, st.y);
}

function judge(row, b, rel, fin, samples, extra) {
  const net = row.path.reduce((a, p) => ({ dx: a.dx + p.dx, dy: a.dy + p.dy }), { dx: 0, dy: 0 });
  const horizontal = Math.abs(net.dx) > 0 && Math.abs(net.dy) < 1;
  const fingerPx = Math.round(horizontal ? Math.abs(net.dx) : Math.abs(net.dy));
  const dyRel = rel.sy - b.sy, dyFin = fin.sy - b.sy;
  const pageRel = Math.round(horizontal ? Math.abs(rel.row - b.row) : Math.abs(dyRel));
  const dirOk = horizontal || net.dy === 0 || Math.sign(dyRel) === -Math.sign(net.dy) || dyRel === 0;
  const ratio = fingerPx ? +(pageRel / fingerPx).toFixed(3) : null;
  const jump = samples.some((s) => Math.abs(s.d) > 3 * s.f + 40);
  const notes = [];
  if (jump) notes.push("JUMP: a step moved the page more than 3x the finger step");
  if (!dirOk) notes.push("page moved the wrong way");
  if (fin.sx !== 0) notes.push(`sideways pan scrollX=${fin.sx}`);
  notes.push(`settled ${Math.round(Math.abs(dyFin))}px after momentum`);
  const staticOk = Math.abs(dyFin) <= 4 && fin.sx === 0;
  const near = ratio !== null && ratio >= 0.9 && ratio <= 1.1;
  let pass;
  switch (row.expect) {
    case "follow": case "follow-diagonal": case "follow-reversal": case "follow-drift":
      pass = near && dirOk && !jump && fin.sx === 0; break;
    case "follow-flick": pass = Math.abs(dyFin) >= 0.9 * fingerPx && dirOk && !jump && fin.sx === 0; break;
    case "static": case "follow-static-x": case "mark-or-static": case "row-x-or-static": pass = staticOk; break;
    case "mark-spin-x": pass = staticOk && (fin.moves - b.moves) > 0; notes.push(`mark pointermoves=${fin.moves - b.moves} cancels=${fin.cancels - b.cancels}`); break;
    case "row-x": pass = Math.abs(fin.row - b.row) >= 20 && Math.abs(dyFin) <= 4; notes.push(`row moved ${Math.round(fin.row - b.row)}px`); break;
    case "row-still-page-follows": pass = Math.abs(fin.row - b.row) <= 2 && near && !jump; break;
    case "toggle": pass = fin.exp !== b.exp; break;
    case "toggle-or-static": pass = fin.exp !== b.exp || staticOk; break;
    case "static-or-nav": pass = staticOk || fin.url !== b.url; break;
    case "bounds": pass = fin.sy >= -1 && fin.sy <= extra.max + 1; notes.push(`scrollY ${fin.sy}/${extra.max}`); break;
    case "focus": pass = !!extra.focused; break;
    default: pass = null;
  }
  return { fingerPx, pagePx: pageRel, ratio, pass, note: notes.join("; ") };
}

async function run() {
  const pw = await loadPlaywright();
  for (const engine of ENGINES) {
    const browser = await pw[engine].launch({ headless: true }).catch((e) => { record({ feature: "ALL", gesture: "launch", width: 0, fingerPx: 0, pagePx: 0, ratio: null, pass: false, note: `${engine} launch failed: ${e.message}`, shot: null, engine }); return null; });
    if (!browser) continue;
    for (const width of [...new Set([...WIDTHS_ALL, ...WIDTHS_STAR])]) {
      const all = WIDTHS_ALL.includes(width);
      const mine = rows.filter((r) => all || r.starred);
      if (!mine.length) continue;
      const ctxs = {};
      const ctxFor = async (land) => {
        const key = land ? "land" : "port";
        if (ctxs[key]) return ctxs[key];
        const size = land ? { w: HEIGHT[width], h: width } : { w: width, h: HEIGHT[width] || 800 };
        const context = await browser.newContext({ viewport: { width: size.w, height: size.h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
        await context.addInitScript(INIT);
        const page = await context.newPage();
        const client = engine === "chromium" ? await context.newCDPSession(page) : null;
        return (ctxs[key] = { context, page, client, size, loaded: null });
      };
      let widthOk = true;
      for (const row of mine) {
        const base = { feature: row.feature, gesture: row.gesture, width, id: row.id, engine, emulated: engine !== "chromium" };
        const shot = join("shots", `${engine}-${width}-${row.id}.jpg`);
        try {
          if (row.engine === "manual") { record({ ...base, fingerPx: 0, pagePx: 0, ratio: null, pass: null, note: `MANUAL: ${row.note}`, shot: null }); continue; }
          const c = await ctxFor(row.viewport === "landscape");
          if (row.viewport === "landscape" && width !== 440) continue; // landscape runs once, at the largest size
          const { page, client, size } = c;
          const url = row.page ? new URL(row.page, args.url).href : args.url;
          const groupKey = `${row.feature}|${url}`;
          if (c.loaded !== groupKey || page.url().split("#")[0] !== url.split("#")[0]) { await ready(page, url); c.loaded = groupKey; }
          await applySetup(page, row.setup);
          if (row.pre === "open-menu") { const t = await resolveStart(page, ".nav-toggle", [], size); await tap(page, client, engine, t); await sleep(500); }
          if (row.pre === "row-scroll-end") await page.evaluate(() => { const r = document.querySelector(".testimonial-row"); if (r) r.scrollLeft = r.scrollWidth; });
          if (row.pre === "focus-first-field") await page.evaluate(() => { const f = document.querySelector("form input, form textarea"); if (f) f.focus(); });

          // sequence rows (F20)
          if (row.steps) {
            const b = await snap(page); let ok = true; const why = [];
            for (const s of row.steps) {
              if (s.op === "tap") { const t = await resolveStart(page, s.target, [], size); if (t.missing) { ok = false; why.push("target missing"); break; } const before = (await snap(page)).exp; await tap(page, client, engine, t); await sleep(500); if ((await snap(page)).exp === before) { ok = false; why.push(`tap on ${s.target} did not flip aria-expanded`); } }
              else { const t = await resolveStart(page, ".site-header", s.path, size); await touchDrag(page, client, engine, t, s.path); await sleep(1500); }
            }
            const f = await snap(page);
            if (f.sy <= b.sy) { ok = false; why.push("page did not move down across the two scrolls"); }
            await page.screenshot({ path: join(OUT, shot), type: "jpeg", quality: 60, scale: "css" });
            record({ ...base, fingerPx: 0, pagePx: Math.round(f.sy - b.sy), ratio: null, pass: engine === "chromium" ? ok : null, note: why.join("; ") || "sequence ok", shot });
            continue;
          }

          const st = await resolveStart(page, row.startSelectorOrPoint, row.path, size);
          if (st.missing) { await page.screenshot({ path: join(OUT, shot), type: "jpeg", quality: 60, scale: "css" }); record({ ...base, fingerPx: 0, pagePx: 0, ratio: null, pass: false, note: `start target not found: ${row.startSelectorOrPoint}`, shot }); continue; }
          const b = await snap(page);
          let rel, samples = [], extra = {};
          if (row.contact) { await tap(page, client, engine, st, row.holdMs); rel = await snap(page); }
          else { const r = await touchDrag(page, client, engine, st, row.path, 0); rel = r.atRelease; samples = r.samples; }
          await sleep(1500);
          const fin = await snap(page);
          extra.max = await page.evaluate(() => document.scrollingElement.scrollHeight - window.innerHeight);
          extra.focused = await page.evaluate(() => /^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || ""));
          let j = judge(row, b, rel, fin, samples, extra);
          if (row.check === "odometers-read-97-297-397") {
            await sleep(1500);
            const odo = await page.evaluate(() => [...document.querySelectorAll(".odo")].map((o) => o.getAttribute("aria-label")));
            const good = JSON.stringify(odo) === JSON.stringify(["$97", "$297", "$397"]);
            j = { ...j, pass: j.pass !== false && good, note: `${j.note}; odometers ${odo.join(",")}` };
          }
          await page.screenshot({ path: join(OUT, shot), type: "jpeg", quality: 60, scale: "css" });
          const note = [j.note, st.shifted ? "start shifted to keep path on screen" : "", `start on ${st.startOn}`, engine === "webkit" && !row.contact ? "WEBKIT-EMULATED: mouse-wheel swipe, not a touch measurement" : ""].filter(Boolean).join("; ");
          record({ ...base, fingerPx: j.fingerPx, pagePx: j.pagePx, ratio: j.ratio, pass: engine === "webkit" && !row.contact ? null : j.pass, note, shot });
          if (fin.sw !== fin.iw) widthOk = false;
        } catch (e) {
          record({ ...base, fingerPx: 0, pagePx: 0, ratio: null, pass: false, note: `ERROR ${String(e.message).split("\n")[0]}`, shot: null });
        }
      }
      // Pass rules 5 and 6, once per engine and width.
      try {
        const { page } = await ctxFor(false);
        await ready(page, args.url);
        const a = await page.evaluate(() => {
          const bad = [];
          for (const el of document.querySelectorAll("*")) {
            if (getComputedStyle(el).touchAction !== "none") continue;
            const scrolls = [...el.querySelectorAll("*")].some((d) => { const o = getComputedStyle(d); return /(auto|scroll)/.test(o.overflowX + o.overflowY) && (d.scrollWidth > d.clientWidth + 1 || d.scrollHeight > d.clientHeight + 1); });
            if (scrolls || /^(HTML|BODY|MAIN|SECTION)$/.test(el.tagName)) bad.push(el.tagName.toLowerCase() + "." + String(el.className).split(" ")[0]);
          }
          const mk = document.querySelector("#mark3d canvas");
          return { sw: document.documentElement.scrollWidth, iw: window.innerWidth, bad, markTA: mk ? getComputedStyle(mk).touchAction : "mark canvas not live", prevent: window.__fw.tmPrevent, np: window.__fw.tmNonPassive.slice(0, 8), errors: window.__fw.errors };
        });
        record({ feature: "ALL", gesture: "scrollWidth-equals-innerWidth", width, id: `ALL-sw-${engine}-${width}`, engine, fingerPx: 0, pagePx: a.sw, ratio: null, pass: a.sw === a.iw && widthOk, note: `scrollWidth ${a.sw}, innerWidth ${a.iw}`, shot: null });
        record({ feature: "ALL", gesture: "static-audit", width, id: `ALL-audit-${engine}-${width}`, engine, fingerPx: 0, pagePx: 0, ratio: null,
          pass: a.bad.length === 0 && a.prevent === 0 && /pan-y/.test(a.markTA),
          note: `touch-action none on containers of scrollable content: [${a.bad.join(", ")}]; mark canvas touch-action: ${a.markTA}; touchmove preventDefault calls: ${a.prevent}; non-passive touch listeners: [${a.np.join(", ")}]; page errors: [${a.errors.join("; ")}]`, shot: null });
      } catch (e) { record({ feature: "ALL", gesture: "static-audit", width, id: `ALL-audit-${engine}-${width}`, engine, fingerPx: 0, pagePx: 0, ratio: null, pass: false, note: `ERROR ${e.message}`, shot: null }); }
      for (const c of Object.values(ctxs)) await c.context.close().catch(() => {});
    }
    await browser.close().catch(() => {});
  }
  flush();
  const t = results.length, p = results.filter((r) => r.pass === true).length, f = results.filter((r) => r.pass === false).length;
  console.log(`battery: ${t} rows, ${p} pass, ${f} fail, ${t - p - f} not judged (manual or webkit-emulated) -> ${join(OUT, "battery-results.json")}`);
}

run().catch((e) => { console.log(`battery crashed: ${e.message}`); flush(); }).finally(() => process.exit(0));
