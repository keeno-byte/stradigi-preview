/* Scroll-scrub hero controller — pins the journey section, maps scroll
 * progress to video.currentTime per scene, no library dependency (no
 * bundler in this repo). Skips entirely under prefers-reduced-motion;
 * css/scroll-scrub.css already renders the static poster fallback for
 * that case. */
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
  var ticking = false;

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

  function update() {
    ticking = false;
    var rect = track.getBoundingClientRect();
    var scrollable = track.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;

    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      return;
    }

    var progress = Math.min(Math.max(-rect.top / scrollable, 0), 1);
    var scenePos = progress * scenes.length;
    var index = Math.min(Math.floor(scenePos), scenes.length - 1);
    var localProgress = Math.min(Math.max(scenePos - index, 0), 1);

    setActiveScene(index);
    scrubVideo(scenes[index], localProgress);
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  setActiveScene(0);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () {
    syncVideoSources();
    onScroll();
  });
  update();
})();
