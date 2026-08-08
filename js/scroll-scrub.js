/* Scroll-scrub — one continuous canvas sequence per section.
 *
 * v3, 2026-08-07. Two architectural changes over v2, both fixing
 * artefacts Keeno saw rather than theory:
 *
 * 1. NO SCENE SWITCHING. The hero was three .ss-scene blocks with a
 *    CSS opacity crossfade between them, and scrolling fast caught
 *    that switch as a visible pulse. But the three "scenes" were only
 *    ever consecutive slices of ONE continuous take, split so the copy
 *    could change. So the film is now a single 180-frame sequence on a
 *    single canvas, and only the CHAPTER COPY crossfades at progress
 *    thresholds. There is no visual switch left to pulse.
 *
 * 2. FULLY DECODED BEFORE SCRUB. v2 drew the nearest already-loaded
 *    frame while the rest streamed in, so pulling fast held a stale
 *    frame and then snapped forward - the "weird refresh." Now every
 *    frame of a section is fetched AND decode()'d before that section
 *    will scrub at all; until then it holds frame 0, which is a stable
 *    picture rather than a jumping one. Preloading starts on idle
 *    right after load, not on approach, so it is almost always ready
 *    before the visitor arrives.
 *
 * Frame blending (draw frame N, blend N+1 over it by the fractional
 * part) carries over from v2 - that is what turns 12fps stills into
 * continuous motion instead of stepping.
 *
 * Reduced motion: the whole module bails and css/scroll-scrub.css
 * shows the poster. No-JS: same. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var sections = Array.prototype.slice.call(document.querySelectorAll(".scroll-scrub"));
  if (!sections.length) return;

  var mobileQuery = window.matchMedia("(max-width: 767px)");
  // Light residual smoothing only: Lenis (js/motion-core.js) supplies
  // the scroll momentum, and stacking a heavy lerp on top reads as lag.
  var LERP = 0.22;
  var SNAP = 0.0004;

  function pad(n) {
    var s = String(n);
    while (s.length < 3) s = "0" + s;
    return s;
  }

  function initSection(section) {
    var track = section.querySelector(".ss-track");
    var canvas = section.querySelector(".ss-canvas");
    if (!track || !canvas) return null;

    var ctx = canvas.getContext("2d");
    var count = parseInt(canvas.getAttribute("data-frame-count"), 10) || 60;
    var chapters = Array.prototype.slice.call(section.querySelectorAll(".ss-copy[data-from]"));
    var dots = Array.prototype.slice.call(section.querySelectorAll(".ss-progress span"));

    var frames = new Array(count);
    var ready = false;
    var base = null;
    var drawn = null;
    var current = 0;
    var rafId = null;

    function activeBase() {
      return canvas.getAttribute(mobileQuery.matches ? "data-frames-mobile" : "data-frames-desktop");
    }

    function load() {
      var want = activeBase();
      if (!want || base === want) return;
      base = want;
      ready = false;
      drawn = null;
      var pending = new Array(count);
      for (var i = 0; i < count; i++) {
        (function (idx) {
          var img = new Image();
          img.decoding = "async";
          img.src = base + "/f_" + pad(idx + 1) + ".jpg";
          frames[idx] = img;
          pending[idx] = (img.decode ? img.decode() : Promise.resolve())
            .catch(function () { /* a single bad frame must not block the set */ });
        })(i);
      }
      // Paint frame 0 the moment it exists so the canvas is never blank.
      if (frames[0].decode) {
        frames[0].decode().then(function () { if (!ready) paint(0); }).catch(function () {});
      } else {
        frames[0].onload = function () { if (!ready) paint(0); };
      }
      Promise.all(pending).then(function () {
        if (base !== want) return; // viewport changed mid-flight
        ready = true;
        wake();
      });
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
    }

    // Chapter handoff. NOT a 50/50 cross-dissolve: two different
    // headlines at half opacity in the same spot render as illegible
    // overlapping mush (seen 2026-08-07 at the boundary). Instead the
    // outgoing chapter clears BEFORE the incoming one arrives, leaving
    // a short beat of pure image between them - which is how film
    // actually handles a chapter change - and each moves vertically so
    // the handoff reads as motion rather than a blink.
    function updateChapters(p) {
      var band = 0.05;
      chapters.forEach(function (el, i) {
        var from = parseFloat(el.getAttribute("data-from"));
        var to = parseFloat(el.getAttribute("data-to"));
        // Windows are strictly sequential: a chapter rises AFTER its
        // own `from` (not before it, which was the bug - that overlapped
        // the previous chapter's exit) and clears after its `to`.
        var o;
        if (p < from) {
          o = 0;
        } else if (from > 0 && p < from + band) {
          o = (p - from) / band;               // rising in
        } else if (to < 1 && p > to + band) {
          o = 0;
        } else if (to < 1 && p > to) {
          o = 1 - (p - to) / band;             // clearing out
        } else {
          o = 1;
        }
        o = Math.max(0, Math.min(1, o));
        el.style.opacity = o;
        el.style.pointerEvents = o > 0.6 ? "auto" : "none";
        // Outgoing lifts away, incoming rises into place.
        var dir = (to < 1 && p > to) ? -1 : 1;
        el.style.transform = "translateY(" + (dir * (1 - o) * 26).toFixed(1) + "px)";
        if (dots[i]) dots[i].classList.toggle("is-active", o > 0.6);
      });
    }

    function target() {
      var rect = track.getBoundingClientRect();
      var scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return null;
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return null;
      return Math.min(Math.max(-rect.top / scrollable, 0), 1);
    }

    function loop() {
      var t = target();
      if (t === null) { rafId = null; return; }
      var delta = t - current;
      var settled = Math.abs(delta) < SNAP;
      current = settled ? t : current + delta * LERP;
      updateChapters(current);
      // Hold frame 0 until the whole set is decoded: a stable picture
      // beats one that jumps forward when stragglers arrive.
      paint(ready ? current * (count - 1) : 0);
      rafId = settled ? null : requestAnimationFrame(loop);
    }

    function wake() {
      if (rafId === null) rafId = requestAnimationFrame(loop);
    }

    load();
    updateChapters(0);
    wake();

    return {
      wake: wake,
      reload: function () { load(); drawn = null; wake(); },
    };
  }

  var controllers = sections.map(initSection).filter(Boolean);

  window.addEventListener("scroll", function () {
    controllers.forEach(function (c) { c.wake(); });
  }, { passive: true });
  window.addEventListener("resize", function () {
    controllers.forEach(function (c) { c.reload(); });
  });
})();
