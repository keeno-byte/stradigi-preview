/* Interactive layer — cursor-driven motion, added 2026-08-07 per the
 * website motion source material (yt-IR1tzLU-r_4): interactivity is
 * what separates a film you watch from a scene you're inside.
 *
 * Two effects, cursor-driven on fine-pointer hover devices, scroll-
 * position-driven on touch devices (touchEquivalents at the foot), and
 * skipped entirely under prefers-reduced-motion:
 *
 * 1. Hero parallax — the active scene's canvas drifts subtly opposite
 *    the cursor (scaled 1.04 so edges never reveal), the copy drifts
 *    slightly with it. Lerped in its own rAF loop so it feels floaty,
 *    matching the scroll feel.
 * 2. Card spotlight — the systems bento cells get a cursor-tracked
 *    radial highlight via per-card CSS vars (--spot-x/--spot-y),
 *    painted by css/interactive.css. Background-only, so it composes
 *    with each cell's own surface color.
 */
(function () {
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var touchUI = window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;
  if (!fine) {
    if (touchUI) touchEquivalents();
    return;
  }

  /* --- 1. Hero parallax ------------------------------------------- */
  var hero = document.querySelector(".scroll-scrub");
  if (hero) {
    var pin = hero.querySelector(".ss-pin");
    var targetX = 0, targetY = 0, curX = 0, curY = 0;
    var parallaxRaf = null;
    var CANVAS_SHIFT = 14;
    var COPY_SHIFT = 7;
    var EASE = 0.06;

    function parallaxLoop() {
      curX += (targetX - curX) * EASE;
      curY += (targetY - curY) * EASE;
      var settled = Math.abs(targetX - curX) < 0.05 && Math.abs(targetY - curY) < 0.05;
      if (settled) { curX = targetX; curY = targetY; }
      var active = pin.querySelector(".ss-scene.is-active");
      if (active) {
        var canvas = active.querySelector(".ss-canvas");
        var copy = active.querySelector(".ss-copy");
        if (canvas) {
          canvas.style.transform =
            "scale(1.04) translate(" + (-curX * CANVAS_SHIFT) + "px," + (-curY * CANVAS_SHIFT) + "px)";
        }
        if (copy) {
          copy.style.transform =
            "translate(" + (curX * COPY_SHIFT) + "px," + (curY * COPY_SHIFT) + "px)";
        }
      }
      parallaxRaf = settled ? null : requestAnimationFrame(parallaxLoop);
    }

    function wake() {
      if (parallaxRaf === null) parallaxRaf = requestAnimationFrame(parallaxLoop);
    }

    pin.addEventListener("mousemove", function (e) {
      var rect = pin.getBoundingClientRect();
      targetX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      wake();
    });
    pin.addEventListener("mouseleave", function () {
      targetX = 0;
      targetY = 0;
      wake();
    });
  }

  /* --- 2. Systems card spotlight ----------------------------------- */
  var cells = Array.prototype.slice.call(document.querySelectorAll(".bento .cell, .price-card, .post-card, .quote-card, .vertical-card, .addon-card, .split-panel"));
  cells.forEach(function (cell) {
    cell.classList.add("spotlight");
    cell.addEventListener("mousemove", function (e) {
      var rect = cell.getBoundingClientRect();
      cell.style.setProperty("--spot-x", (e.clientX - rect.left) + "px");
      cell.style.setProperty("--spot-y", (e.clientY - rect.top) + "px");
      // JS-driven hover class: CSS :hover alone misses when the reveal
      // transition slides the cell under a stationary cursor.
      cell.classList.add("spot-on");
    });
    cell.addEventListener("mouseleave", function () {
      cell.classList.remove("spot-on");
    });
  });

  /* --- Phone equivalents (gesture SOP section 9) -------------------
   * A thumb has no cursor; what it produces is scroll. Both effects
   * above therefore follow scroll POSITION on touch devices, so the same
   * offset always paints the same state, up or down, and nothing runs on
   * a timer of its own.
   * 1. Hero drift: the film canvas (held at 1.04 so no edge shows)
   *    drifts against the pin's progress, a depth cue under the scrub.
   * 2. Card spotlight: the glow rides a line at mid-screen as each card
   *    scrolls through it, sweeping top-left to bottom-right. */
  function touchEquivalents() {
    var DRIFT = 14;
    var journey = document.getElementById("journey");
    var heroCanvas = journey && journey.querySelector(".ss-canvas");
    // Same travel rule as js/scroll-scrub.js, so progress spans the pin.
    var travel = heroCanvas
      ? (parseInt(heroCanvas.getAttribute("data-travel"), 10) ||
        (parseInt(heroCanvas.getAttribute("data-frame-count"), 10) || 60) * 10)
      : 0;
    var spots = Array.prototype.slice.call(document.querySelectorAll(".bento .cell, .price-card, .post-card, .quote-card, .vertical-card, .addon-card, .split-panel"));
    spots.forEach(function (cell) { cell.classList.add("spotlight"); });

    var queued = false;
    function paint() {
      queued = false;
      var vh = window.innerHeight || 1;

      if (heroCanvas && travel) {
        var p = Math.max(0, Math.min(1, -journey.getBoundingClientRect().top / travel));
        heroCanvas.style.transform =
          "scale(1.04) translate3d(0," + ((0.5 - p) * 2 * DRIFT).toFixed(2) + "px,0)";
      }

      var line = vh * 0.5;
      for (var i = 0; i < spots.length; i++) {
        var cell = spots[i];
        var r = cell.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) { cell.classList.remove("spot-on"); continue; }
        var on = r.top < line && r.bottom > line;
        cell.classList.toggle("spot-on", on);
        if (!on) continue;
        var k = (line - r.top) / r.height; // 0 at the card's top edge, 1 at its bottom
        cell.style.setProperty("--spot-x", (r.width * (0.2 + 0.6 * k)).toFixed(1) + "px");
        cell.style.setProperty("--spot-y", (line - r.top).toFixed(1) + "px");
      }
    }
    function queue() {
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    queue();
  }
})();
