/* Motion core — Lenis + GSAP ScrollTrigger, one clock.
 *
 * 2026-08-07. Replaces the hand-rolled IntersectionObserver +
 * one-shot-CSS-transition choreography with the actual production
 * stack for premium scroll work: momentum smooth-scroll (Lenis) plus
 * real scrubbed timelines (GSAP ScrollTrigger). Verified current
 * practice, and GSAP is free for commercial client sites since the
 * Webflow acquisition.
 *
 * Why this matters, concretely - the difference the earlier build
 * could not produce:
 *   - a one-shot CSS transition fires once and cannot reverse; a
 *     scrubbed timeline is BOUND to scroll position, so scrolling back
 *     runs it backwards. That reversibility is most of what reads as
 *     "expensive" on the reference site.
 *   - multiple elements can share one timeline, so an object crossing
 *     the frame and the headline it carries move in genuine lockstep
 *     instead of two independent animations that happen to overlap.
 *   - native scroll is stepped; Lenis gives weighted momentum. This is
 *     the single biggest "feel" differentiator and no amount of
 *     easing inside the page can fake it.
 *
 * THE CLOCK RULE (learned the hard way in ~/freight-motion-site, whose
 * SmoothScroll.tsx carries the same warning): Lenis and ScrollTrigger
 * both want to own "where is the page." Left alone they run on
 * separate rAF ticks and pinned scenes judder a frame behind the DOM.
 * Lenis is driven FROM gsap.ticker, and ScrollTrigger updates FROM
 * Lenis's scroll event. One clock, no drift.
 *
 * window.lenis is exposed on purpose: Lenis owns scroll position, so
 * window.scrollTo() gets animated back on the next frame and headless
 * capture scripts need a handle that lands deterministically. */
import { gsap } from "../assets/vendor/gsap-index.js";
import { ScrollTrigger } from "../assets/vendor/ScrollTrigger.js";
import Lenis from "../assets/vendor/lenis.mjs";

var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

gsap.registerPlugin(ScrollTrigger);
window.gsap = gsap;
window.ScrollTrigger = ScrollTrigger;

if (!prefersReduced) {
  var lenis = new Lenis({
    // lerp, not duration: duration-based easing restarts a fixed-length
    // ease on every wheel event, which on a long continuous scroll reads
    // as repeated catch-up rather than one flowing movement. lerp is
    // frame-rate independent and continuous - smoother through exactly
    // the long pinned sections this page is built on.
    // 0.075 read as floaty lag under real hands (Keeno: "scroll behavior
    // is still just not smooth") - 0.1 keeps the momentum but tracks the
    // wheel tighter.
    lerp: 0.1,
    wheelMultiplier: 0.9,
    touchMultiplier: 1.5,
    syncTouch: true,
  });
  lenis.on("scroll", ScrollTrigger.update);
  window.lenis = lenis;

  gsap.ticker.add(function (time) {
    lenis.raf(time * 1000); // ticker reports seconds, Lenis wants ms
  });
  gsap.ticker.lagSmoothing(0);
}

document.documentElement.classList.add("motion-core-ready");

/* ---------------- entrance + scrubbed choreography ---------------- */
if (!prefersReduced) {
  // Horizontal entrances: real scrubbed travel, so scrolling back
  // reverses them instead of leaving content stranded.
  gsap.utils.toArray(".cx-left, .cx-right").forEach(function (el) {
    var fromX = el.classList.contains("cx-left") ? -70 : 70;
    gsap.fromTo(el,
      { x: fromX, autoAlpha: 0 },
      {
        x: 0, autoAlpha: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%", end: "top 45%", scrub: 0.8 },
      });
  });

  gsap.utils.toArray(".cx-up").forEach(function (el) {
    gsap.fromTo(el,
      { y: 44, autoAlpha: 0 },
      {
        y: 0, autoAlpha: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", end: "top 55%", scrub: 0.8 },
      });
  });

  // Staggered groups: children arrive in sequence, scrubbed together.
  gsap.utils.toArray(".cx-stagger").forEach(function (group) {
    var kids = group.children;
    if (!kids.length) return;
    gsap.fromTo(kids,
      { y: 42, autoAlpha: 0 },
      {
        y: 0, autoAlpha: 1, ease: "power2.out", stagger: 0.08,
        scrollTrigger: { trigger: group, start: "top 88%", end: "top 42%", scrub: 0.8 },
      });
  });

  // Word-mask headlines: each word rises out of its own clip.
  gsap.utils.toArray(".cx-words").forEach(function (host) {
    var words = host.querySelectorAll(".cx-word-inner");
    if (!words.length) return;
    gsap.fromTo(words,
      { yPercent: 100 },
      {
        yPercent: 0, ease: "power3.out", stagger: 0.045,
        scrollTrigger: { trigger: host, start: "top 88%", end: "top 55%", scrub: 0.7 },
      });
  });

  // Continuous drift: an object travelling across the frame, its
  // position bound to scroll. This is the plane-crossing behaviour.
  gsap.utils.toArray("[data-drift], [data-drift-y]").forEach(function (el) {
    var dx = parseFloat(el.getAttribute("data-drift")) || 0;
    var dy = parseFloat(el.getAttribute("data-drift-y")) || 0;
    gsap.fromTo(el,
      { x: dx * 100, y: dy * 100 },
      {
        x: -dx * 100, y: -dy * 100, ease: "none",
        scrollTrigger: {
          trigger: el.closest("section") || el,
          start: "top bottom", end: "bottom top", scrub: 1.1,
        },
      });
  });

  // Who-we-help cards: each arrives as its own moment - alternating
  // side, a slight scale-up and a whisper of rotation - so the grid
  // reads as four distinct businesses rather than one block fading up.
  gsap.utils.toArray(".vertical-card").forEach(function (card, i) {
    var fromLeft = i % 2 === 0;
    gsap.fromTo(card,
      { x: fromLeft ? -54 : 54, y: 30, scale: 0.94, rotate: fromLeft ? -1.2 : 1.2, autoAlpha: 0 },
      {
        x: 0, y: 0, scale: 1, rotate: 0, autoAlpha: 1,
        ease: "power3.out", duration: 0.9,
        scrollTrigger: { trigger: card, start: "top 86%", toggleActions: "play none none reverse" },
      });
    // Slow push-in on the photo while the card is on screen: motion
    // that continues after arrival, not a one-shot entrance.
    var img = card.querySelector(".card-media img");
    if (img) {
      gsap.fromTo(img, { scale: 1.14 }, {
        scale: 1, ease: "none",
        scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: 1.2 },
      });
    }
  });

  ScrollTrigger.refresh();
}

/* ---------------- load-in: set the scene -------------------------- */
/* Short curtain so the hero arrives composed rather than assembling in
 * front of the visitor. Cleared on window load, on fonts ready, or on
 * a hard timeout - whichever lands first. The timeout matters: a
 * curtain that only a successful load can lift will trap the page
 * behind it if any single asset stalls. */
(function () {
  var veil = document.querySelector(".page-veil");
  if (!veil) return;
  var lifted = false;
  // The veil is a branded beat (their own line), not a spinner: hold it
  // long enough for the line to land, never past the hard ceiling.
  var shownAt = performance.now();
  var MIN_SHOW = prefersReduced ? 0 : 1350;
  function lift() {
    if (lifted) return;
    var waited = performance.now() - shownAt;
    if (waited < MIN_SHOW) { setTimeout(lift, MIN_SHOW - waited); return; }
    lifted = true;
    document.documentElement.classList.add("veil-done");
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    // The hero's opening chapter ("One standard") must already be on
    // screen when the veil clears - Keeno flagged the logo-only flash.
    // Only the header gets an entrance; the copy is simply there.
    if (!prefersReduced && window.gsap) {
      gsap.from(".site-header", { y: -18, autoAlpha: 0, duration: 0.7, ease: "power3.out" });
      scrambleSettle(document.querySelector("#journey .ss-copy[data-from='0'] .ss-title"));
    }
  }

  // One-shot scramble-settle on the hero headline (the reel's
  // character-flicker beat): glyphs churn briefly, then lock in left to
  // right. The real text is back verbatim by the end - and is also what
  // no-JS, reduced-motion, and screen-reader users get throughout.
  function scrambleSettle(el) {
    if (!el) return;
    var finalText = el.textContent;
    var GLYPHS = "#/\\|=+*<>_";
    var DURATION = 700;
    var t0 = performance.now();
    el.setAttribute("aria-label", finalText);
    function tick(now) {
      var p = Math.min((now - t0) / DURATION, 1);
      var settled = Math.floor(p * finalText.length);
      var out = "";
      for (var i = 0; i < finalText.length; i++) {
        var ch = finalText[i];
        if (i < settled || ch === " " || ch === "," || ch === ".") out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(tick);
      else {
        el.textContent = finalText;
        el.removeAttribute("aria-label");
      }
    }
    requestAnimationFrame(tick);
  }
  if (document.readyState === "complete") setTimeout(lift, 200);
  else window.addEventListener("load", function () { setTimeout(lift, 200); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(lift, 350); });
  setTimeout(lift, 2600); // hard ceiling
})();
