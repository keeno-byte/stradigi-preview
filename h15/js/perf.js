/* ?perf=1 only: rAF gap recorder for the hub's Simulator runs. No listeners on scroll, wheel or touch. */
(function () {
  var g = [], last = 0, N = 4000;
  var d = document.createElement("div");
  d.style.cssText = "position:fixed;top:env(safe-area-inset-top,0);left:0;z-index:2147483647;background:rgba(0,0,0,.82);color:#7CFC00;font:700 14px/1.25 ui-monospace,Menlo,monospace;padding:6px 8px;white-space:pre;pointer-events:none";
  document.body.appendChild(d);
  function pct(a, p) { var s = a.slice().sort(function (x, y) { return x - y; }); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; }
  function tick(t) {
    if (last) { g.push(t - last); if (g.length > N) g.shift(); }
    last = t;
    if (g.length && g.length % 20 === 0) d.textContent = "n " + g.length + "\nmed " + pct(g, .5).toFixed(1) + "  p95 " + pct(g, .95).toFixed(1) + "\np99 " + pct(g, .99).toFixed(1) + "  max " + Math.max.apply(null, g).toFixed(1) + "\n>33ms " + g.filter(function (x) { return x > 33; }).length + "  >50ms " + g.filter(function (x) { return x > 50; }).length;
    requestAnimationFrame(tick);
  }
  window.__perf = function () { return { n: g.length, med: pct(g, .5), p95: pct(g, .95), p99: pct(g, .99), max: Math.max.apply(null, g.length ? g : [0]), over33: g.filter(function (x) { return x > 33; }).length, over50: g.filter(function (x) { return x > 50; }).length }; };
  requestAnimationFrame(tick);
})();
