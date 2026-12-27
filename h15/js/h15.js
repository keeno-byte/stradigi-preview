/* /h15/ shared behaviour (lead-owned). No scroll, wheel or touchmove listeners, no rAF tied to scroll. */
(function () {
  var d = document, de = d.documentElement;
  de.classList.add("js");
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* reveals: once per block */
  var rv = [].slice.call(d.querySelectorAll("[data-reveal]"));
  if (!("IntersectionObserver" in window) || reduce) { rv.forEach(function (e) { e.classList.add("is-in"); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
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
})();
