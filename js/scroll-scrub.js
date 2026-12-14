/* Scroll-scrub — GSAP ScrollTrigger pinned canvas sequence.
 *
 * v4, 2026-08-07. Fixes the "screen resets on the second scroll and
 * snaps / bounces" that survived v3, and the cause was structural, not
 * a tuning value: the page was running TWO competing scroll systems.
 * The pin was CSS `position: sticky` while the frame position came
 * from this file's own rAF loop, which bailed out when the section
 * left view and left its progress value stale - so coming back in, it
 * lerped from a stale number and that catch-up read as a snap. Layer
 * Lenis momentum on top of a CSS sticky element and fast scroll makes
 * it bounce at the pin boundary too.
 *
 * ScrollTrigger was already loaded on the page and does all of this
 * properly: a real pin-spacer (so the layout never jumps when the pin
 * engages or releases), `anticipatePin` for fast entry, and scrub that
 * is inherently symmetric - the same scroll offset always produces the
 * same frame whether you arrived scrolling down or up, because
 * progress is derived from position rather than accumulated.
 *
 * So this module now owns no scroll math at all. ScrollTrigger reports
 * progress; this just paints. One clock, one source of truth.
 *
 * Frame blending (draw frame N, blend N+1 by the fractional part)
 * carries over - it is what turns 12fps stills into continuous motion.
 * Every frame is decoded before the section will scrub, so a fast pull
 * can never catch a half-loaded set. */
import { gsap } from "../assets/vendor/gsap-index.js";
import { ScrollTrigger } from "../assets/vendor/ScrollTrigger.js";

gsap.registerPlugin(ScrollTrigger);

var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var sections = Array.prototype.slice.call(document.querySelectorAll(".scroll-scrub"));

if (!reduceMotion && sections.length) {
  var mobileQuery = window.matchMedia("(max-width: 767px)");
  // Phones never pin (Keeno, 2026-12-13: nothing may hold the screen
  // during a swipe). gsap.matchMedia builds the desktop pin only at 768px
  // and up and kills it when the width drops below, so a phone turned to
  // landscape (844px) gets the desktop film and back again without a
  // stale pin-spacer left in the page.
  var mm = gsap.matchMedia();
  var DESK = "(min-width: 768px)";
  var PHONE = "(max-width: 767px)";

  function pad(n) {
    var s = String(n);
    while (s.length < 3) s = "0" + s;
    return s;
  }

  sections.forEach(function (section) {
    var pin = section.querySelector(".ss-pin");
    if (!pin) return;

    // Crossfade mode: two stills, layer B's opacity bound to scroll.
    // No frames, no canvas - a dissolve between two frames of the same
    // camera segment has no seam to show.
    if (section.classList.contains("ss-xfade")) {
      var layerB = section.querySelector(".ss-layer--b");
      var layerA = section.querySelector(".ss-layer--a");
      var travelX = parseInt(section.getAttribute("data-travel"), 10) || 620;
      // .ss-copy defaults to opacity:0 (JS-owned in canvas mode). Here
      // the copy simply rides the whole dissolve, so show it outright.
      Array.prototype.forEach.call(section.querySelectorAll(".ss-copy"), function (el) {
        el.style.opacity = 1;
        el.style.pointerEvents = "auto";
      });
      if (layerB) {
        gsap.set(layerB, { opacity: 0 });
        var dissolve = function (self) {
          var p = self.progress;
          // Ease the dissolve so the web "arrives" rather than ramps
          // linearly; both layers breathe with a whisper of scale.
          var e = p * p * (3 - 2 * p);
          layerB.style.opacity = e;
          var s = 1.035 - 0.035 * e;
          if (layerA) layerA.style.transform = "scale(" + s + ")";
          layerB.style.transform = "scale(" + (1 + 0.02 * (1 - e)) + ")";
        };
        mm.add(DESK, function () {
          ScrollTrigger.create({
            trigger: section,
            start: "top top",
            end: "+=" + travelX,
            pin: pin,
            pinSpacing: true,
            anticipatePin: 1,
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: dissolve,
          });
        });
        // Phone: the dissolve rides the section's own passage. It starts
        // as the frame comes up from the bottom and is complete while the
        // frame still fills the top 70% of the screen, so the finished web
        // is seen, not just passed.
        mm.add(PHONE, function () {
          ScrollTrigger.create({
            trigger: section,
            start: "top 85%",
            end: "bottom 70%",
            scrub: true,
            invalidateOnRefresh: true,
            onUpdate: dissolve,
            onRefresh: dissolve,
          });
        });
      }
      return;
    }

    var canvas = section.querySelector(".ss-canvas");
    if (!canvas) return;

    var ctx = canvas.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    // Mobile sets may carry fewer, portrait-cropped frames (the 2x
    // between-frame blending hides the coarser sampling).
    var countDesktop = parseInt(canvas.getAttribute("data-frame-count"), 10) || 60;
    var countMobile = parseInt(canvas.getAttribute("data-frame-count-mobile"), 10) || countDesktop;
    var count = countDesktop;
    // Scroll distance the pinned section consumes. Enough that the film
    // reads as continuous motion, not so much that it drags: ~10px of
    // scroll per frame is the sweet spot found by testing both extremes
    // (220vh dragged, 150vh finished in one flick).
    var travel = parseInt(canvas.getAttribute("data-travel"), 10) || count * 10;
    var chapters = Array.prototype.slice.call(section.querySelectorAll(".ss-copy[data-from]"));
    var dots = Array.prototype.slice.call(section.querySelectorAll(".ss-progress span"));

    var frames = new Array(count);
    var ready = false;
    var base = null;
    var drawn = null;
    var lastProgress = 0;

    function activeBase() {
      return canvas.getAttribute(mobileQuery.matches ? "data-frames-mobile" : "data-frames-desktop");
    }

    function fetchFrame(idx) {
      var img = new Image();
      img.decoding = "async";
      img.src = base + "/f_" + pad(idx + 1) + ".jpg";
      frames[idx] = img;
      return (img.decode ? img.decode() : Promise.resolve()).catch(function () {});
    }

    function load() {
      var want = activeBase();
      if (!want || base === want) return;
      base = want;
      count = mobileQuery.matches ? countMobile : countDesktop;
      frames = new Array(count);
      ready = false;
      drawn = null;

      // Perf audit (2026-09-13): every frame used to fire in one
      // synchronous loop, all 90 (mobile)/180 (desktop) requests at once,
      // competing with frame 0 — and every other page-critical resource —
      // for the same connection pool. Frame 0 still fires immediately,
      // full priority (that's the still that has to paint fast); the
      // REST defer behind requestIdleCallback so the browser gets a real
      // chance at first paint before this section's own multi-megabyte
      // backlog starts. onUpdate already holds frame 0 until `ready`
      // flips true (see its own comment on why that's correct, not just
      // convenient), so a slightly later `ready` costs nothing but the
      // thing this fix exists to give back: bandwidth, during the window
      // that matters most.
      var frame0 = fetchFrame(0);
      frame0.then(function () { if (!ready) paint(0); });

      function loadRest() {
        if (base !== want) return; // a breakpoint swap superseded this before idle time arrived
        var pending = [frame0];
        for (var i = 1; i < count; i++) pending.push(fetchFrame(i));
        Promise.all(pending).then(function () {
          if (base !== want) return;
          ready = true;
          paint(lastProgress * (count - 1));
        });
      }
      if ("requestIdleCallback" in window) {
        requestIdleCallback(loadRest, { timeout: 2000 });
      } else {
        setTimeout(loadRest, 0); // Safari has no requestIdleCallback — still yields a tick to the critical path
      }
    }

    function sizeCanvas() {
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(rect.width * dpr);
      var h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        drawn = null;
      }
    }

    function cover(img, alpha) {
      var cw = canvas.width, ch = canvas.height;
      var scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    function usable(i) {
      var img = frames[i];
      return img && img.complete && img.naturalWidth ? img : null;
    }

    function paint(pos) {
      var lower = Math.max(0, Math.min(Math.floor(pos), count - 1));
      var frac = pos - lower;
      var a = usable(lower);
      if (!a) return;
      var b = frac > 0.001 ? usable(lower + 1) : null;
      var key = lower + (b ? "-" + frac.toFixed(3) : "");
      if (drawn === key) return;
      sizeCanvas();
      cover(a, 1);
      if (b) cover(b, frac);
      drawn = key;
      // Announce the frame actually on screen (not raw scroll progress) so
      // overlays like js/opening-labels.js never run ahead of a loading film.
      canvas.dispatchEvent(new CustomEvent("ss:paint", { detail: { pos: lower + (b ? frac : 0), count: count } }));
    }

    // Chapters hand off sequentially with a short beat of pure image
    // between them. Not a 50/50 dissolve - two headlines at half
    // opacity in the same spot render as illegible mush.
    function updateChapters(p) {
      var band = 0.05;
      chapters.forEach(function (el, i) {
        var from = parseFloat(el.getAttribute("data-from"));
        var to = parseFloat(el.getAttribute("data-to"));
        var o;
        if (p < from) o = 0;
        else if (from > 0 && p < from + band) o = (p - from) / band;
        else if (to < 1 && p > to + band) o = 0;
        else if (to < 1 && p > to) o = 1 - (p - to) / band;
        else o = 1;
        o = Math.max(0, Math.min(1, o));
        el.style.opacity = o;
        el.style.pointerEvents = o > 0.6 ? "auto" : "none";
        var dir = (to < 1 && p > to) ? -1 : 1;
        el.style.transform = "translateY(" + (dir * (1 - o) * 26).toFixed(1) + "px)";
        if (dots[i]) dots[i].classList.toggle("is-active", o > 0.6);
      });
    }

    // Perf audit (2026-09-13): load() used to fire unconditionally here —
    // confirmed live, every .scroll-scrub section on the page fetched its
    // full frame set (90 mobile/4.2MB, 180 desktop/11MB) the instant the
    // page loaded, regardless of whether that section was anywhere near
    // the viewport yet. Gated behind IntersectionObserver so a section
    // below the fold defers its own multi-megabyte fetch until scroll is
    // actually approaching it — rootMargin starts the fetch slightly
    // before it's on screen so there's no visible pop-in once it arrives.
    // A section already in view on initial load (typically the hero)
    // fires immediately, same as before — this doesn't slow that case
    // down, it just stops every OTHER section from competing with it.
    if ("IntersectionObserver" in window) {
      var loadObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            load();
            loadObserver.unobserve(section);
          }
        });
      }, { rootMargin: "200% 0px" });
      loadObserver.observe(section);
    } else {
      load(); // no IO support — fall back to the original eager behavior
    }
    function refreshFilm() {
      load();
      drawn = null;
      paint(ready ? lastProgress * (count - 1) : 0);
    }

    mm.add(DESK, function () {
      updateChapters(0);
      ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "+=" + travel,
        pin: pin,
        pinSpacing: true,
        // Smooths the pin engaging when someone arrives at speed, which
        // is exactly when the old sticky pin used to jump.
        anticipatePin: 1,
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          lastProgress = self.progress;
          updateChapters(self.progress);
          // Until every frame is decoded, hold frame 0: a stable picture
          // beats one that jumps forward as stragglers arrive.
          paint(ready ? self.progress * (count - 1) : 0);
        },
        onRefresh: refreshFilm,
      });
      // Leaving desktop: hand the chapters back to the stylesheet, which
      // on a phone lays them out in reading order instead of crossfading.
      return function () {
        chapters.forEach(function (el) {
          el.style.opacity = "";
          el.style.transform = "";
          el.style.pointerEvents = "";
        });
      };
    });

    // Phone: the film sits in page flow above the copy and plays over its
    // own exit, from its top reaching the top of the screen until its
    // bottom does. Every finger movement moves the page; the film only
    // changes what is drawn inside a box that is scrolling away.
    mm.add(PHONE, function () {
      ScrollTrigger.create({
        trigger: canvas,
        start: "top top",
        end: "bottom top",
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          lastProgress = self.progress;
          paint(ready ? self.progress * (count - 1) : 0);
        },
        onRefresh: refreshFilm,
      });
    });
  });

  // Refresh on a WIDTH change only. iOS Safari fires "resize" every time
  // the toolbar collapses or expands (innerHeight changes, width does
  // not); refreshing then re-measured every pin mid-scroll and the hero
  // jumped. ScrollTrigger's own ignoreMobileResize already skips those
  // height-only events; this listener used to bypass it. Desktop window
  // resizes still change width, so they still refresh exactly as before.
  var lastWidth = window.innerWidth;
  window.addEventListener("resize", function () {
    if (window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    ScrollTrigger.refresh();
  });
}
