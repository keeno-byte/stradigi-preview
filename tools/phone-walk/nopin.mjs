#!/usr/bin/env node
// Phone never pins (WEBSITE-KEY 2026-12-13, rows N1 and N14; N2 is this script failing on the frozen build).
//
//   node tools/phone-walk/nopin.mjs --url http://127.0.0.1:8793/index.html [--widths 393,320,440] [--out DIR]
//
// N1  From top to bottom in 40 px touch steps: every step moves scrollY, every visible section's
//     top moves by exactly the same amount, and no element in <main> keeps the same top for two
//     steps in a row while the page moved. No .pin-spacer exists at width 767 or less.
// N14 S2 (chaos dissolve) and S6 (crane) are driven by their own passage through the screen:
//     20 stops down then the same 20 stops up give the same state at the same stop (no history),
//     the state runs from start to finish over the passage, and the stage is never blank.
//
// Exits 1 on any fail, 0 when every row passes. The control (N2) is running this against the
// frozen build on 8792: if it passes there, this check is wrong.
//
// Honest limits: chromium only, touch through CDP Input.synthesizeScrollGesture (real compositor
// touch scrolling, fling suppressed so a step is a step). "Not blank" is a PNG-size heuristic on
// an element screenshot: a flat fill compresses to a few KB, a drawn scene does not.
import { writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => {
  if (v.startsWith("--")) a.push([v.slice(2), all[i + 1] && !all[i + 1].startsWith("--") ? all[i + 1] : "1"]);
  return a;
}, []));
if (!args.url) { console.log("usage: nopin.mjs --url URL [--widths 393,320,440] [--out DIR]"); process.exit(2); }
const WIDTHS = (args.widths || "393,320,440").split(",").map(Number);
const HEIGHT = { 320: 568, 393: 695, 440: 956 };
const STEP = 40;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function loadPlaywright() {
  const tries = ["playwright", join(process.env.HOME || "", "2ndPrime-OS/node_modules/playwright/index.mjs")];
  for (const t of tries) { try { return await import(t); } catch { /* next */ } }
  throw new Error("playwright not importable; run via npx -p playwright@1.66 node ... or set NODE_PATH");
}

const frames = (page, n = 3) => page.evaluate((k) => new Promise((done) => {
  const tick = () => (k-- <= 0 ? done() : requestAnimationFrame(tick));
  tick();
}), n);

async function ready(page, url) {
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("veil-done"), null, { timeout: 8000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: 15000 }).catch(() => {});
  await sleep(1500);
}

async function jump(page, y) {
  await page.evaluate((yy) => {
    if (window.lenis && window.lenis.scrollTo) window.lenis.scrollTo(yy, { immediate: true, force: true });
    else window.scrollTo(0, yy);
  }, y);
  await sleep(250);
  await frames(page);
}

// One sample: scrollY, the top of every section in <main>, and the top of every element in
// <main> that overlaps the screen. The header lives outside <main>, which is the one exemption.
const sample = (page) => page.evaluate(() => {
  const vh = window.innerHeight;
  const sections = [...document.querySelectorAll("main > section")].map((s, i) => {
    const r = s.getBoundingClientRect();
    return { i, label: s.getAttribute("aria-label") || s.id || s.className || "section", top: r.top, vis: r.bottom > 0 && r.top < vh };
  });
  const els = {};
  const all = document.querySelectorAll("main *");
  for (let i = 0; i < all.length; i++) {
    const r = all[i].getBoundingClientRect();
    if (!r.width || !r.height || r.bottom <= 0 || r.top >= vh) continue;
    els[i] = r.top;
  }
  return { y: window.scrollY, max: document.scrollingElement.scrollHeight - vh, sections, els };
});

const describe = (page, idx) => page.evaluate((i) => {
  const el = document.querySelectorAll("main *")[i];
  if (!el) return "?";
  const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/).join(".") : "";
  return el.tagName.toLowerCase() + cls + " position:" + getComputedStyle(el).position;
}, idx);

async function n1(page, client, w, h) {
  const fails = [];
  const spacers = await page.evaluate(() => document.querySelectorAll(".pin-spacer").length);
  if (spacers) fails.push(`${spacers} .pin-spacer at ${w}px`);
  await jump(page, 0);
  let prev = await sample(page);
  const held = {}; // element index -> consecutive held steps
  const heldReported = new Set();
  let steps = 0;
  while (prev.y < prev.max - 1 && steps < 2000) {
    await client.send("Input.synthesizeScrollGesture", {
      x: Math.round(w / 2), y: Math.round(h * 0.65), yDistance: -STEP, xDistance: 0,
      gestureSourceType: "touch", speed: 600, preventFling: true,
    });
    await frames(page);
    const cur = await sample(page);
    steps++;
    const dy = cur.y - prev.y;
    if (Math.abs(dy) < 1) { fails.push(`step ${steps} at y=${Math.round(prev.y)}: scrollY did not move`); if (fails.length > 40) break; prev = cur; continue; }
    cur.sections.forEach((s, i) => {
      const p = prev.sections[i];
      if (!p || !(s.vis || p.vis)) return;
      const moved = p.top - s.top;
      if (Math.abs(moved - dy) > 1) fails.push(`step ${steps} y=${Math.round(cur.y)}: section "${s.label}" moved ${moved.toFixed(1)} while page moved ${dy.toFixed(1)}`);
    });
    for (const k of Object.keys(cur.els)) {
      if (prev.els[k] === undefined) { held[k] = 0; continue; }
      held[k] = Math.abs(cur.els[k] - prev.els[k]) < 0.5 ? (held[k] || 0) + 1 : 0;
      if (held[k] >= 2 && !heldReported.has(k)) {
        heldReported.add(k);
        fails.push(`step ${steps} y=${Math.round(cur.y)}: held still for 2 steps: ${await describe(page, Number(k))}`);
      }
    }
    if (fails.length > 40) break;
    prev = cur;
  }
  return { row: "N1", width: w, steps, endY: Math.round(prev.y), max: Math.round(prev.max), pass: fails.length === 0, fails: fails.slice(0, 40) };
}

// N14: the section's own state at 20 stops across its passage, down then up.
const SCENES = [
  { id: "S2", sel: ".ss-xfade", stage: ".ss-xfade .ss-pin", state: () => {
    const b = document.querySelector(".ss-xfade .ss-layer--b");
    return b ? Number(getComputedStyle(b).opacity) : null;
  }, full: 1 },
  { id: "S6", sel: ".band3d--crane", stage: ".band3d--crane .band3d-stage", state: () =>
    document.querySelectorAll(".band3d--crane .crane-systems li.is-placed").length, full: 6 },
];

async function n14(page, w, h) {
  const out = [];
  for (const sc of SCENES) {
    const fails = [];
    await jump(page, 0);
    const span = await page.evaluate((sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const top = r.top + window.scrollY;
      return { from: Math.max(0, top - window.innerHeight), to: top + r.height };
    }, sc.sel);
    if (!span) { out.push({ row: "N14", scene: sc.id, width: w, pass: false, fails: ["section missing"] }); continue; }
    const stops = Array.from({ length: 20 }, (_, i) => Math.round(span.from + (span.to - span.from) * (i / 19)));
    const down = [], up = [], blank = [];
    for (const y of stops) {
      await jump(page, y);
      down.push(await page.evaluate(sc.state));
      const box = await page.locator(sc.stage).first().boundingBox().catch(() => null);
      if (box && box.y < h && box.y + box.height > 0) {
        const clip = { x: 0, y: Math.max(0, box.y), width: w, height: Math.min(h, box.y + box.height) - Math.max(0, box.y) };
        if (clip.height > 60) {
          const png = await page.screenshot({ clip });
          if (png.length < 6000) blank.push(`y=${y} (${png.length} B)`);
        }
      }
    }
    for (const y of [...stops].reverse()) { await jump(page, y); up.unshift(await page.evaluate(sc.state)); }
    // A flick or back-to-top covers the whole passage in one frame, so nothing
    // on the way gets the chance to reset what the far end set. The 20 stops
    // above are gentle enough to hide that.
    await jump(page, stops[19]);
    await jump(page, stops[0]);
    const jumped = await page.evaluate(sc.state);
    if (!(jumped <= 0.02)) fails.push(`jump from the end to the start leaves ${jumped}`);
    stops.forEach((y, i) => {
      if (down[i] === null || Math.abs(down[i] - up[i]) > 0.02) fails.push(`stop ${i} y=${y}: down ${down[i]} vs up ${up[i]}`);
    });
    if (!(down[0] <= 0.02)) fails.push(`does not start at rest: ${down[0]}`);
    if (!(down[19] >= sc.full - 0.02)) fails.push(`does not finish inside its passage: ${down[19]} of ${sc.full}`);
    if (blank.length) fails.push(`blank stage at ${blank.join(", ")}`);
    out.push({ row: "N14", scene: sc.id, width: w, pass: fails.length === 0, down, up, fails });
  }
  return out;
}

const pw = await loadPlaywright();
const browser = await pw.chromium.launch({ headless: true });
const results = [];
const errors = [];
for (const w of WIDTHS) {
  const h = HEIGHT[w] || 695;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${w}: ${e.message}`));
  const client = await context.newCDPSession(page);
  await ready(page, args.url);
  results.push(await n1(page, client, w, h));
  results.push(...(await n14(page, w, h)));
  await context.close();
}
await browser.close();

const pass = results.every((r) => r.pass) && errors.length === 0;
if (args.out) {
  mkdirSync(resolve(args.out), { recursive: true });
  writeFileSync(join(resolve(args.out), "nopin-results.json"), JSON.stringify({ url: args.url, pass, errors, results }, null, 1));
}
for (const r of results) {
  console.log(`${r.pass ? "PASS" : "FAIL"} ${r.row}${r.scene ? " " + r.scene : ""} @${r.width}${r.steps ? ` steps=${r.steps} endY=${r.endY}/${r.max}` : ""}`);
  for (const f of (r.fails || []).slice(0, 6)) console.log("   - " + f);
}
if (errors.length) console.log("page errors:\n   - " + errors.slice(0, 6).join("\n   - "));
console.log(pass ? "NOPIN PASS" : "NOPIN FAIL");
process.exit(pass ? 0 : 1);
