// Which animations run, and when, after load at 1280 (R6-A C11 probe).
import { join } from "node:path";
const pw = await import(join(process.env.HOME, "2ndPrime-OS/node_modules/playwright/index.mjs"));
const url = process.argv[2];
const b = await pw.chromium.launch({ headless: true });
const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
const t0 = Date.now();
await p.goto(url, { waitUntil: "load" });
console.log("load", Date.now() - t0);
for (let k = 0; k < 8; k++) {
  const r = await p.evaluate(() => ({ t: Math.round(performance.now()), run: document.getAnimations().filter((a) => a.playState === "running").map((a) => (a.animationName || a.transitionProperty) + "@" + (a.effect && a.effect.target ? (a.effect.target.className && a.effect.target.className.baseVal === undefined ? a.effect.target.className : a.effect.target.tagName) : "") + ":" + Math.round(a.startTime || 0) + ":" + Math.round(a.currentTime || 0)).join(" "), mods: !!window.ScrollTrigger, pinParent: (document.querySelector("#journey .ss-pin")||{}).parentElement && document.querySelector("#journey .ss-pin").parentElement.className }));
  console.log(JSON.stringify(r).slice(0, 1500));
  await new Promise((r) => setTimeout(r, 700));
}
await b.close();
