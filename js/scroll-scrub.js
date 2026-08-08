/* Scroll-scrub controller — canvas frame-sequence engine.
 *
 * v2, 2026-08-07: rewritten from video.currentTime seeking to JPEG
 * frame-sequence swapping per the website motion source material
 * (yt-IR1tzLU-r_4) and the SOP's Technique B addendum. Seeking a
 * compressed video costs a keyframe-locate + decode on every scroll
 * tick; swapping pre-decoded frames on a canvas costs neither, which is
 * the root-cause fix for scroll jank rather than the earlier lerp-only
 * mitigation (the lerp survives here as easing, not as the fix).
 *
 * v2.1: generalized to any number of .scroll-scrub sections on a page
 * (hero journey + manifesto), each with its own scenes and progress.
 * Per-canvas frame count via data-frame-count (default 60).
 *
 * Skips entirely under prefers-reduced-motion; css/scroll-scrub.css
 * renders the static poster fallback for that case. No-JS visitors get
 * each scene's poster via the same CSS. LERP_FACTOR is the one feel
 * tunable: lower = floatier, higher = tighter. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var sections = Array.prototype.slice.call(document.querySelectorAll(".scroll-scrub"));
  if (!sections.length) return;

  var mobileQuery = window.matchMedia("(max-width: 767px)");
  // Lenis (js/motion-core.js) now supplies scroll momentum, so this
  // only needs light residual smoothing; the old 0.07 compounded with
  // Lenis into visible lag.
  var LERP_FACTOR = 0.2;
  var SNAP_EPSILON = 0.0006;

  function frameUrl(base, index) {
    var n = String(index + 1);
    while (n.length < 3) n = "0" + n;
    return base + "/f_" + n + ".jpg";
  }

  function initSection(section) {
    var track = section.querySelector(".ss-track");
    var scenes = Array.prototype.slice.call(section.querySelectorAll(".ss-scene"));
    var dots = Array.prototype.slice.call(section.querySelectorAll(".ss-progress span"));
    if (!track || !scenes.length) return null;

    var sceneStates = scenes.map(function (scene) {
      var canvas = scene.querySelector(".ss-canvas");
      return {
        el: scene,
        canvas: canvas,
        ctx: canvas ? canvas.getContext("2d") : null,
        frameCount: canvas ? (parseInt(canvas.getAttribute("data-frame-count"), 10) || 60) : 60,
        frames: [],
        loaded: 0,
        loadStarted: false,
        drawnIndex: -1,
        base: null,
      };
    });

    function activeBase(state) {
      var attr = mobileQuery.matches ? "data-frames-mobile" : "data-frames-desktop";
      return state.canvas ? state.canvas.getAttribute(attr) : null;
    }

    function loadScene(state) {
      if (!state) return;
      var base = activeBase(state);
      if (!base || (state.loadStarted && state.base === base)) return;
      state.loadStarted = true;
      state.base = base;
      state.frames = new Array(state.frameCount);
      state.loaded = 0;
      state.drawnIndex = -1;
      for (var i = 0; i < state.frameCount; i++) {
        (function (idx) {
          var img = new Image();
          img.decoding = "async";
          img.onload = function () {
            state.loaded++;
            if (idx === 0 && state.drawnIndex === -1) drawBlended(state, 0);
          };
          img.src = frameUrl(base, idx);
          state.frames[idx] = img;
        })(i);
      }
    }

    function sizeCanvas(state) {
      var canvas = state.canvas;
      if (!canvas) return;
      var rect = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(rect.width * dpr);
      var h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        state.drawnIndex = -1;
      }
    }

    function frameReady(state, index) {
      var img = state.frames[index];
      return img && img.complete && img.naturalWidth ? img : null;
    }

    // Nearest loaded frame at or below the target, so loading gaps hold
    // the last good frame instead of jumping forward and back (the
    // "pulse" seen 2026-08-07).
    function nearestLoadedBelow(state, index) {
      for (var i = index; i >= 0; i--) {
        if (frameReady(state, i)) return i;
      }
      return -1;
    }

    function drawCover(state, img, alpha) {
      var ctx = state.ctx;
      var cw = state.canvas.width;
      var ch = state.canvas.height;
      var scale = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      var dw = img.naturalWidth * scale;
      var dh = img.naturalHeight * scale;
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }

    // Continuous scrub: draw the frame below the fractional position,
    // then blend the next frame on top by the fractional part. Turns
    // 12fps extracted stills into smooth apparent motion instead of
    // visible stepping.
    function drawBlended(state, framePos) {
      if (!state.ctx) return;
      var lower = Math.floor(framePos);
      var frac = framePos - lower;
      var loadedLower = nearestLoadedBelow(state, lower);
      if (loadedLower === -1) return;
      var imgA = state.frames[loadedLower];
      var imgB = loadedLower === lower ? frameReady(state, lower + 1) : null;
      var key = loadedLower + (imgB ? frac.toFixed(3) : "");
      if (state.drawnIndex === key) return;
      sizeCanvas(state);
      drawCover(state, imgA, 1);
      if (imgB && frac > 0.001) drawCover(state, imgB, frac);
      state.drawnIndex = key;
    }

    var activeIndex = -1;
    var currentProgress = 0;
    var rafId = null;

    function setActiveScene(index) {
      if (index === activeIndex) return;
      activeIndex = index;
      scenes.forEach(function (scene, i) {
        scene.classList.toggle("is-active", i === index);
      });
      dots.forEach(function (dot, i) {
        dot.classList.toggle("is-active", i === index);
      });
      loadScene(sceneStates[index]);
      loadScene(sceneStates[index + 1]);
    }

    function applyProgress(progress) {
      var scenePos = progress * scenes.length;
      var index = Math.min(Math.floor(scenePos), scenes.length - 1);
      var localProgress = Math.min(Math.max(scenePos - index, 0), 1);
      setActiveScene(index);
      var state = sceneStates[index];
      if (state) {
        var last = state.frameCount - 1;
        drawBlended(state, Math.min(localProgress * last, last));
      }
    }

    function computeTargetProgress() {
      var rect = track.getBoundingClientRect();
      var scrollable = track.offsetHeight - window.innerHeight;
      if (scrollable <= 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
        return null;
      }
      return Math.min(Math.max(-rect.top / scrollable, 0), 1);
    }

    function loop() {
      var target = computeTargetProgress();
      if (target === null) {
        rafId = null;
        return;
      }
      var delta = target - currentProgress;
      if (Math.abs(delta) < SNAP_EPSILON) {
        currentProgress = target;
        applyProgress(currentProgress);
        rafId = null;
        return;
      }
      currentProgress += delta * LERP_FACTOR;
      applyProgress(currentProgress);
      rafId = requestAnimationFrame(loop);
    }

    function ensureLoop() {
      if (rafId === null) {
        rafId = requestAnimationFrame(loop);
      }
    }

    function reloadForViewport() {
      sceneStates.forEach(function (state) {
        var base = activeBase(state);
        if (state.loadStarted && state.base !== base) {
          state.loadStarted = false;
          loadScene(state);
        }
        state.drawnIndex = -1;
      });
    }

    setActiveScene(0);
    loadScene(sceneStates[0]);
    loadScene(sceneStates[1]);
    ensureLoop();

    return { ensureLoop: ensureLoop, reloadForViewport: reloadForViewport };
  }

  var controllers = sections.map(initSection).filter(Boolean);

  window.addEventListener("scroll", function () {
    controllers.forEach(function (c) { c.ensureLoop(); });
  }, { passive: true });
  window.addEventListener("resize", function () {
    controllers.forEach(function (c) {
      c.reloadForViewport();
      c.ensureLoop();
    });
  });
})();
