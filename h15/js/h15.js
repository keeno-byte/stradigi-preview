/* /h15/ shared behaviour (lead-owned). No scroll, wheel or touchmove listeners, no rAF tied to scroll. */
(function () {
  var d = document, de = d.documentElement;
  de.classList.add("js");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* reveals: once per block */
  var rv = [].slice.call(d.querySelectorAll("[data-reveal]"));
  if (!("IntersectionObserver" in window) || reduce) { rv.forEach(function (e) { e.classList.add("is-in"); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px 35% 0px", threshold: 0 });
    rv.forEach(function (e) { io.observe(e); });
  }
  /* loops: [data-loop] videos load when near, play only while in view, one at a time; never under reduced motion */
  var vids = [].slice.call(d.querySelectorAll("video[data-loop]"));
  if (vids.length && !reduce && "IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { var v = e.target; if (v.preload === "none") { v.preload = "auto"; v.load(); } near.unobserve(v); } }); }, { rootMargin: "100% 0px 100% 0px" });
    var vis = new IntersectionObserver(function (es) { es.forEach(function (e) { var v = e.target; if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: 0.25 });
    vids.forEach(function (v) { v.muted = true; near.observe(v); vis.observe(v); });
  }
  /* mobile menu toggle (aria) */
  var t = d.querySelector("[data-nav-toggle]"), m = d.getElementById("h15-menu");
  if (t && m) m.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) { t.setAttribute("aria-expanded", "false"); m.hidden = true; } });
  if (t && m) t.addEventListener("click", function () { var o = t.getAttribute("aria-expanded") === "true"; t.setAttribute("aria-expanded", String(!o)); m.hidden = o; });
  /* booking form: never loaded from a page-load timer, and never while the page is moving. src is set (1) after a Book tap once the card is in view and the page has been still 300 ms (hard fallback 1500 ms after the tap), (2) 500 ms after load when the URL is #book, (3) when the card has been in view 1200 ms AND the page has been still 600 ms. Stillness is read by polling scrollTop every 150 ms while the card is in view: no scroll, wheel or touch listener, no rAF. */
  var fr = d.querySelector("iframe[data-src]");
  if (fr) {
    var go = function () { if (fr.dataset.src) { fr.src = fr.dataset.src; fr.removeAttribute("data-src"); stop(); } };
    var card = fr.closest(".h15-c-form-card") || fr.parentNode;
    var tapHard = null, tapPending = false, poll = null, inViewMs = 0, stillMs = 0, lastTop = -1, hasIO = "IntersectionObserver" in window, inView = false;
    var top = function () { return (d.scrollingElement || d.documentElement).scrollTop; };
    var stop = function () { clearInterval(poll); poll = null; inViewMs = 0; stillMs = 0; lastTop = -1; };
    var start = function () {
      if (poll || !fr.dataset.src) return;
      inViewMs = 0; stillMs = 0; lastTop = top();
      poll = setInterval(function () {
        var t = top(); inViewMs += 150;
        if (t === lastTop) stillMs += 150; else { stillMs = 0; lastTop = t; }
        if ((tapPending && stillMs >= 300) || (inViewMs >= 1200 && stillMs >= 600)) go();
      }, 150);
    };
    if (hasIO) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { inView = e.isIntersecting; if (inView) start(); else stop(); });
      }, { threshold: 0 }).observe(card);
    }
    d.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href$="#book"]');
      if (!a || !fr.dataset.src) return;
      clearTimeout(tapHard); tapHard = setTimeout(go, 1500);
      tapPending = true; if (hasIO && inView) start();
    });
    if (location.hash === "#book") { var h = function () { setTimeout(go, 500); }; if (d.readyState === "complete") h(); else window.addEventListener("load", h); }
  }
})();
