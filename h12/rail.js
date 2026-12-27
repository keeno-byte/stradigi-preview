/* Station rail (wild round 1, w3). The rail is plain anchors in index.html
 * and works with no script; this file only marks where you are:
 *   aria-current="location" on the dot whose station holds the reading line,
 *   .is-passed on the dots before it (the lights the S already turned on).
 * It never listens to wheel, touch or scroll and never calls preventDefault:
 * scroll stays the browser's (CONCEPT.md check 5). */
(function () {
  "use strict";
  var dots = Array.prototype.slice.call(document.querySelectorAll(".rail-dot"));
  if (!dots.length || !("IntersectionObserver" in window)) return;

  var stations = dots.map(function (a) {
    return document.getElementById(a.getAttribute("href").split("#")[1]);
  });
  var visible = new Array(stations.length);
  var current = -1;

  function paint(i) {
    if (i === current) return;
    current = i;
    dots.forEach(function (a, k) {
      if (k === i) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
      a.classList.toggle("is-passed", i > -1 && k < i);
    });
  }

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      visible[stations.indexOf(e.target)] = e.isIntersecting;
    });
    var i = -1;
    for (var k = 0; k < visible.length; k++) if (visible[k]) i = k;
    if (i === -1) {
      // Between stations (hero, street, finale): keep the last station
      // passed lit as passed, none current.
      var y = window.innerHeight * 0.5;
      var passed = -1;
      stations.forEach(function (s, k) {
        if (s && s.getBoundingClientRect().bottom < y) passed = k;
      });
      current = -2;
      dots.forEach(function (a, k) {
        a.removeAttribute("aria-current");
        a.classList.toggle("is-passed", k <= passed);
      });
      return;
    }
    paint(i);
  // Round 5 (w13): the stations are stops on one flight, and each article
  // runs from its object's dwell to the next one's. The reading line is now
  // a thin band just under the header (12-13 % down), so the dot that is lit
  // is the object on screen; the old 40-60 % band lit the NEXT dot halfway
  // through a dwell (proof/w13/r2, Authority Builder showing, dot 3 lit).
  }, { rootMargin: "-12% 0px -87% 0px", threshold: 0 });

  stations.forEach(function (s) { if (s) io.observe(s); });
})();

/* Round 2 (w6): two small jobs that only make sense with script and motion.
 * Both start from the finished state in the HTML, so a failed or absent
 * script leaves every list open and every window lit. */
(function () {
  "use strict";
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still) return;

  // Stations read as scenes: number, name, one line, a link. The full
  // deliverable list stays one tap away rather than filling the frame.
  Array.prototype.forEach.call(document.querySelectorAll(".station-detail[open]"), function (d) {
    d.removeAttribute("open");
  });

  // Finale: the six windows switch on one by one the first time the row
  // is in view (delays in css/hero-night.css), then stay on.
  var row = document.querySelector(".lit-row");
  if (!row || !("IntersectionObserver" in window)) return;
  var wins = row.querySelectorAll(".lit-window");
  row.classList.add("is-armed");
  var io = new IntersectionObserver(function (entries) {
    if (!entries.some(function (e) { return e.isIntersecting; })) return;
    Array.prototype.forEach.call(wins, function (w) { w.classList.add("is-on"); });
    io.disconnect();
  }, { threshold: 0.35 });
  io.observe(row);
})();
