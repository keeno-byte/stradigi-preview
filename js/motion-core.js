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
// Phones and tablets: no hover, a finger for a pointer. Every effect
// below that is timed on desktop gets a scroll-position-bound version
// here instead (gesture SOP section 9: a timed one-shot with no finger
// input is a FAIL on the phone). Desktop branches are untouched.
var touchUI = window.matchMedia("(hover: none) and (pointer: coarse)").matches;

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
    // Touch stays native (syncTouch off). With syncTouch on, Lenis
    // preventDefaulted touchmove and re-drove the page itself at
    // touchMultiplier x the finger (1.5 made the page outrun the thumb by
    // half again), so a phone had two scroll owners: Lenis and the
    // browser's own momentum. Off, Lenis only smooths the wheel and just
    // reads native touch scroll (onNativeScroll), still emitting "scroll"
    // so ScrollTrigger stays on one clock. Page travel = finger travel.
    syncTouch: false,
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
        // Phone: the same arrival, but bound to the thumb (scrub) rather
        // than a 0.9 s play the finger cannot hold or reverse. The range
        // ends at 60 percent so a card is fully landed before it reaches
        // the middle of a short phone screen.
        scrollTrigger: touchUI
          ? { trigger: card, start: "top 94%", end: "top 60%", scrub: true }
          : { trigger: card, start: "top 86%", toggleActions: "play none none reverse" },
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
  function lift(force) {
    if (lifted) return;
    var waited = performance.now() - shownAt;
    if (force !== true && waited < MIN_SHOW) { setTimeout(lift, MIN_SHOW - waited); return; }
    lifted = true;
    document.documentElement.classList.add("veil-done");
    if (window.ScrollTrigger) ScrollTrigger.refresh();
    // The hero's opening chapter ("One standard") must already be on
    // screen when the veil clears - Keeno flagged the logo-only flash.
    // Only the header gets an entrance; the copy is simply there.
    // Phone: no timed entrance or scramble here - both are bound to the
    // hero scroll instead (see "phone: header + hero headline" below).
    if (!prefersReduced && window.gsap && !touchUI) {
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
  // A thumb that touches the curtain (tap or the start of a swipe) wants
  // the page now: lift at once instead of holding the 1.35 s beat. Safe
  // before load for the same reason the hard ceiling is - the page under
  // the veil is already readable. Mouse users never fire touchstart, so
  // desktop keeps the timed beat exactly as it was.
  veil.addEventListener("touchstart", function () { lift(true); }, { passive: true, once: true });
})();

/* ---------------- phone: header + hero headline follow the thumb ---- */
/* Desktop gets a timed header drop-in and a 700 ms scramble on the hero
 * headline. On a phone both become scroll-position-bound, so the same
 * scroll offset always shows the same state, up or down:
 *   - the header slides out of the way as the hero pin engages (the
 *     film gets the whole screen and the bar never sits over hero copy)
 *     and settles back in over the last stretch of the pin;
 *   - the first headline scrambles out as chapter one hands off, and
 *     re-settles left to right when the thumb scrolls back. */
if (!prefersReduced && touchUI) {
  (function () {
    var journey = document.getElementById("journey");
    if (!journey) return;
    var header = document.querySelector(".site-header");
    var menu = document.querySelector(".mobile-menu");
    var canvas = journey.querySelector(".ss-canvas");
    var title = journey.querySelector(".ss-copy[data-from='0'] .ss-title");
    var chapter = title && title.closest(".ss-copy");
    var chapterTo = chapter ? parseFloat(chapter.getAttribute("data-to")) || 0.29 : 0.29;
    var finalText = title ? title.textContent : "";
    var GLYPHS = "#/\\|=+*<>_";
    var HIDE_PX = 120, SHOW_PX = 160;
    // The pin is ~1,600 px with the toggle off-screen, so any deliberate
    // upward scroll brings the header back. Separate show/hide distances
    // (hysteresis) so a rubber-band bounce or a thumb wobble at the pin
    // edges cannot flicker it.
    var REVEAL_UP_PX = 24, REHIDE_DOWN_PX = 64;
    var nav = header && header.querySelector(".nav");
    var lastHeader = null, lastTitle = null, lastInert = null;
    var lastP = 0, lastS = null, upRun = 0, downRun = 0, revealed = false, easeTimer = 0;

    function setRevealed(on) {
      if (on === revealed) return;
      revealed = on;
      // Direction flips ease; the scroll-bound slide at the pin edges
      // stays 1:1 with the thumb, so the transition is cleared after.
      // A timer, not transitionend: a flip that changes nothing on screen
      // fires no transitionend and would leave the easing stuck on.
      header.style.transition = "transform 0.22s ease-out";
      clearTimeout(easeTimer);
      easeTimer = setTimeout(function () { header.style.transition = ""; }, 260);
    }

    // Same travel rule as js/scroll-scrub.js, so this trigger spans
    // exactly the pinned hero.
    function travel() {
      if (!canvas) return 1900;
      return parseInt(canvas.getAttribute("data-travel"), 10) ||
        (parseInt(canvas.getAttribute("data-frame-count"), 10) || 60) * 10;
    }

    // moved: false for refreshes and menu repaints, where a jump in
    // progress is a relayout or no scroll at all, not the thumb's direction.
    function paintHeader(p, moved) {
      if (!header) return;
      lastP = p;
      var t = travel();
      var s = p * t;
      if (moved && lastS !== null) {
        var d = s - lastS;
        if (d < 0) { upRun -= d; downRun = 0; }
        else if (d > 0) { downRun += d; upRun = 0; }
        if (!revealed && upRun >= REVEAL_UP_PX) setRevealed(true);
        else if (revealed && downRun >= REHIDE_DOWN_PX) setRevealed(false);
      }
      lastS = s;
      var out = Math.min(1, s / HIDE_PX) * Math.min(1, Math.max(0, t - s) / SHOW_PX);
      // Never hide a menu the visitor just opened.
      if (revealed || (menu && menu.classList.contains("is-open"))) out = 0;
      var v = out > 0.001 ? "translateY(" + (-out * 100).toFixed(2) + "%)" : "";
      if (v !== lastHeader) { header.style.transform = v; lastHeader = v; }
      // Off-screen links must not take keyboard focus.
      var away = out > 0.001;
      if (nav && away !== lastInert) { nav.toggleAttribute("inert", away); lastInert = away; }
    }

    document.addEventListener("stradigi:menu", function (e) {
      // Snap, not ease: the visitor is reaching for the menu now. On close
      // the header stays shown until they scroll down again.
      if (!header) return;
      clearTimeout(easeTimer);
      header.style.transition = "";
      if (!e.detail.open) { revealed = true; upRun = downRun = 0; }
      paintHeader(lastP, false);
    });

    function paintTitle(p) {
      if (!title || !finalText) return;
      // Unsettle across the chapter's own fade-out band (scroll-scrub.js
      // fades it over data-to .. data-to + 0.05).
      var p0 = chapterTo - 0.04, p1 = chapterTo + 0.05;
      var k = Math.max(0, Math.min(1, (p - p0) / (p1 - p0)));
      var out;
      if (k === 0) {
        out = finalText;
      } else {
        var settled = Math.round((1 - k) * finalText.length);
        // Glyph picked from index + quantised position, never Math.random:
        // the same scroll offset must paint the same characters.
        var step = Math.floor(p * 400);
        out = "";
        for (var i = 0; i < finalText.length; i++) {
          var ch = finalText[i];
          if (i < settled || ch === " " || ch === "," || ch === ".") out += ch;
          else out += GLYPHS[(i * 7 + step) % GLYPHS.length];
        }
      }
      if (out === lastTitle) return;
      lastTitle = out;
      title.textContent = out;
      if (k === 0) title.removeAttribute("aria-label");
      else title.setAttribute("aria-label", finalText);
    }

    ScrollTrigger.create({
      trigger: journey,
      start: "top top",
      end: function () { return "+=" + travel(); },
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        paintHeader(self.progress, true);
        paintTitle(self.progress);
      },
      onRefresh: function (self) {
        paintHeader(self.progress, false);
        paintTitle(self.progress);
      },
    });
  })();
}
