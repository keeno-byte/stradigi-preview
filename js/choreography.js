/* Scroll choreography — element-level motion, added 2026-08-07.
 *
 * The gap this closes (Keeno, correctly): the scroll-scrub sections
 * animate the BACKGROUND while content sits still on top of it. The
 * reference site (yt-IR1tzLU-r_4 / the freight reel) animates OBJECTS
 * through space and lets them carry content with them - a plane
 * crossing frame that drags the headline in, a crane moving cargo
 * across the layout. That is horizontal, continuous, and content-
 * carrying. This module supplies those primitives site-wide.
 *
 * Primitives:
 *   .cx-left / .cx-right   entrance slide from the side
 *   .cx-up                 entrance rise (bigger travel than .reveal)
 *   .cx-stagger            children enter in sequence
 *   .cx-words              headline split to words, staggered rise
 *   [data-drift="0.12"]    CONTINUOUS scroll-linked horizontal drift;
 *                          positive drifts right, negative left. This
 *                          is the "plane crossing frame" behaviour -
 *                          motion tied to scroll position, not a
 *                          one-shot entrance.
 *   [data-drift-y="0.1"]   same, vertical (depth parallax)
 *
 * All entrances are opt-in and content is visible by default, so no-JS
 * and reduced-motion visitors lose nothing. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;

  /* --- word splitting (must run before the reveal observer) -------- */
  var wordHosts = document.querySelectorAll(".cx-words");
  Array.prototype.forEach.call(wordHosts, function (host) {
    if (host.dataset.cxSplit) return;
    var text = host.textContent.trim();
    host.dataset.cxSplit = "1";
    host.textContent = "";
    text.split(/\s+/).forEach(function (word, i) {
      var outer = document.createElement("span");
      outer.className = "cx-word";
      var inner = document.createElement("span");
      inner.className = "cx-word-inner";
      inner.textContent = word;
      inner.style.transitionDelay = (i * 45) + "ms";
      outer.appendChild(inner);
      host.appendChild(outer);
      // real space between words, outside the clipping mask (a space
      // inside an overflow:hidden mask gets trimmed and welds words
      // together - the freight-motion-site bug, not re-learned here)
      host.appendChild(document.createTextNode(" "));
    });
  });

  if (reduceMotion) {
    root.classList.add("cx-static");
    return;
  }
  root.classList.add("cx-ready");

  /* --- entrance reveals ------------------------------------------- */
  var entrances = document.querySelectorAll(".cx-left, .cx-right, .cx-up, .cx-stagger, .cx-words");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("cx-in");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: "0px 0px -8% 0px" });
    Array.prototype.forEach.call(entrances, function (el) { io.observe(el); });
  } else {
    Array.prototype.forEach.call(entrances, function (el) { el.classList.add("cx-in"); });
  }

  /* --- continuous scroll-linked drift ------------------------------ */
  var drifters = Array.prototype.slice.call(document.querySelectorAll("[data-drift], [data-drift-y]"))
    .map(function (el) {
      return {
        el: el,
        x: parseFloat(el.getAttribute("data-drift")) || 0,
        y: parseFloat(el.getAttribute("data-drift-y")) || 0,
        cur: 0,
        target: 0,
      };
    });

  if (!drifters.length) return;

  var rafId = null;
  var EASE = 0.085;

  function measure() {
    var vh = window.innerHeight;
    drifters.forEach(function (d) {
      var rect = d.el.getBoundingClientRect();
      // -1 when the element is just below the fold, +1 when just above:
      // a normalized travel position through the viewport.
      var center = rect.top + rect.height / 2;
      d.target = (center - vh / 2) / (vh / 2);
      d.target = Math.max(-1.6, Math.min(1.6, d.target));
    });
  }

  function frame() {
    var moving = false;
    drifters.forEach(function (d) {
      var delta = d.target - d.cur;
      if (Math.abs(delta) > 0.0008) {
        d.cur += delta * EASE;
        moving = true;
      } else {
        d.cur = d.target;
      }
      var tx = -d.cur * d.x * 100;
      var ty = -d.cur * d.y * 100;
      d.el.style.transform = "translate3d(" + tx.toFixed(2) + "px," + ty.toFixed(2) + "px,0)";
    });
    rafId = moving ? requestAnimationFrame(frame) : null;
  }

  function onScroll() {
    measure();
    if (rafId === null) rafId = requestAnimationFrame(frame);
  }

  measure();
  drifters.forEach(function (d) { d.cur = d.target; });
  frame();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
})();
