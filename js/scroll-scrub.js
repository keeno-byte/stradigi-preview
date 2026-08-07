/* Scroll-scrub hero controller — pins the journey section, maps scroll
 * progress to video.currentTime per scene, no library dependency (no
 * bundler in this repo). Skips entirely under prefers-reduced-motion;
 * css/scroll-scrub.css already renders the static poster fallback for
 * that case.
 *
 * Progress is lerped (not snapped) toward the raw scroll-derived target -
 * 2026-08-07, per Keeno's "floaty and cinematic" preference after the
 * first version felt stuttery. Raw scroll -> video.currentTime seeks are
 * expensive (keyframe locate + decode), so snapping straight to a fast
 * scroll's target queued up seeks faster than they could resolve. LERP_FACTOR
 * is the one tunable: lower = more lag/floatier, higher = tighter/snappier. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var section = document.querySelector(".scroll-scrub");
  if (!section || reduceMotion) return;

  var track = section.querySelector(".ss-track");
  var scenes = Array.prototype.slice.call(section.querySelectorAll(".ss-scene"));
  var dots = Array.prototype.slice.call(section.querySelectorAll(".ss-progress span"));
  if (!track || !scenes.length) return;

  var mobileQuery = window.matchMedia("(max-width: 767px)");

  function syncVideoSources() {
    var isMobile = mobileQuery.matches;
    scenes.forEach(function (scene) {
      var video = scene.querySelector(".ss-video");
      if (!video) return;
      var src = isMobile ? video.getAttribute("data-src-mobile") : video.getAttribute("data-src-desktop");
      if (src && video.getAttribute("src") !== src) {
        video.setAttribute("src", src);
      }
    });
  }

  syncVideoSources();

  var activeIndex = -1;
  var currentProgress = 0;
  var rafId = null;
  var LERP_FACTOR = 0.065;
  var SNAP_EPSILON = 0.0008;

  function setActiveScene(index) {
    if (index === activeIndex) return;
    activeIndex = index;
    scenes.forEach(function (scene, i) {
      scene.classList.toggle("is-active", i === index);
    });
    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === index);
    });
  }

  function scrubVideo(scene, localProgress) {
    var video = scene.querySelector(".ss-video");
    if (!video || !video.duration || isNaN(video.duration) || !isFinite(video.duration)) return;
    var target = localProgress * video.duration;
    if (Math.abs(video.currentTime - target) > 0.03) {
      video.currentTime = target;
    }
  }

  function applyProgress(progress) {
    var scenePos = progress * scenes.length;
    var index = Math.min(Math.floor(scenePos), scenes.length - 1);
    var localProgress = Math.min(Math.max(scenePos - index, 0), 1);
    setActiveScene(index);
    scrubVideo(scenes[index], localProgress);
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

  setActiveScene(0);
  window.addEventListener("scroll", ensureLoop, { passive: true });
  window.addEventListener("resize", function () {
    syncVideoSources();
    ensureLoop();
  });
  ensureLoop();
})();
