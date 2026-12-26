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
// here instead (gesture SOP section 9). 2026-12-25: entrances on touch are
// one-shot CSS transitions started by an IntersectionObserver (compositor
// runs them; a per-frame scrubbed tween stepped against iOS's own scroll
// and read as choppy), by Keeno's call. Desktop branches are untouched.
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
// Phones: the card / headline entrances are NOT driven per frame by script.
// A scrubbed GSAP tween re-writes opacity and transform on the main thread
// at the page's frame clock (about 60 Hz), while the browser scrolls the
// page itself on the compositor (up to 120 Hz on a ProMotion iPhone, and
// ahead of script). The entrance then visibly steps against the scroll,
// the "low frame rate" look. So on touch devices each group is launched
// once when it scrolls into view and a CSS transition on transform and
// opacity (compositor-run, display-rate, unaffected by main-thread work)
// plays it. Desktop keeps the scrubbed version; reduced-motion keeps
// everything visible (nothing is hidden or animated).
var cssEntrance = touchUI && !prefersReduced;
if (cssEntrance) {
  document.documentElement.classList.add("cx-touch-entrance");
  var cxTargets = document.querySelectorAll(".cx-left, .cx-right, .cx-stagger, .cx-words");
  cxTargets.forEach(function (el) {
    var kids = el.classList.contains("cx-stagger") ? el.children : el.classList.contains("cx-words") ? el.querySelectorAll(".cx-word-inner") : [];
    for (var i = 0; i < kids.length; i++) kids[i].style.setProperty("--cx-i", Math.min(i, 8));
  });
  if ("IntersectionObserver" in window) {
    var cxIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("cx-in");
        cxIO.unobserve(en.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    cxTargets.forEach(function (el) { cxIO.observe(el); });
  } else {
    cxTargets.forEach(function (el) { el.classList.add("cx-in"); });
  }
}
if (!prefersReduced) {
  // Horizontal entrances: real scrubbed travel, so scrolling back
  // reverses them instead of leaving content stranded.
  gsap.utils.toArray(".cx-left, .cx-right").forEach(function (el) {
    if (cssEntrance) return;
    var fromX = el.classList.contains("cx-left") ? -70 : 70;
    gsap.fromTo(el,
      { x: fromX, autoAlpha: 0 },
      {
        x: 0, autoAlpha: 1, ease: "power3.out",
        // R5: same clamp as the stagger below; at 390 the mark block sat
        // at alpha < 0.5 after a fast scroll (both before and after R4).
        scrollTrigger: { trigger: el, start: "clamp(top 98%)", end: "clamp(top 72%)", scrub: 0.5 },
      });
  });

  // Staggered groups: children arrive in sequence, scrubbed together.
  gsap.utils.toArray(".cx-stagger").forEach(function (group) {
    if (cssEntrance) return;
    var kids = group.children;
    if (!kids.length) return;
    gsap.fromTo(kids,
      { y: 42, autoAlpha: 0 },
      {
        y: 0, autoAlpha: 1, ease: "power2.out", stagger: 0.08,
        // R5 fast-scroll safety. Round 4's full-page capture showed "long
        // dead dark stretches": with end at top 42% and a 0.8 s scrub, a
        // fast wheel left whole groups at near-zero alpha, and a group in
        // the last screen of the page could never reach 42% at all.
        // clamp() caps both ends at the page's real scroll range, the
        // window finishes by 62% (still a visible rise), and a 0.5 s
        // scrub catches up before the eye lands.
        scrollTrigger: { trigger: group, start: "clamp(top 98%)", end: "clamp(top 72%)", scrub: 0.5 },
      });
  });

  // Word-mask headlines: each word rises out of its own clip.
  gsap.utils.toArray(".cx-words").forEach(function (host) {
    if (cssEntrance) return;
    var words = host.querySelectorAll(".cx-word-inner");
    if (!words.length) return;
    gsap.fromTo(words,
      { yPercent: 100 },
      {
        yPercent: 0, ease: "power3.out", stagger: 0.045,
        scrollTrigger: { trigger: host, start: "top 88%", end: "top 55%", scrub: 0.7 },
      });
  });

  /* R5 M29: How it works. The line fills with the scroll and each step
   * lights as the light reaches its node. Scroll-bound, so it reverses;
   * no pin on any width. The CSS default is the lit final frame, so the
   * script only ever darkens what it is about to light. */
  /* Progress is read from the element's own rect on every scroll frame,
   * not from ScrollTrigger start/end: the bands above pin lazily (their
   * WebGL builds on approach), so cached trigger positions were a screen
   * early or late depending on refresh order (R5 stills at 1280: the line
   * was full on arrival, then empty while in view). A rect cannot drift.
   * Lenis scrolls the window, so one scroll listener stays on its clock. */
  function rectProgress(el, from, to) {
    // from/to: viewport fractions where the element's top starts / ends.
    var vh = window.innerHeight, top = el.getBoundingClientRect().top;
    return Math.max(0, Math.min(1, (vh * from - top) / (vh * (from - to))));
  }
  var r5Jobs = [];

  /* R5 M29: How it works. The line fills with the scroll and each step
   * lights as the light reaches its node; reverses on scroll-back; no pin
   * on any width. The CSS default is the lit final frame, so the script
   * only ever darkens what it is about to light. */
  gsap.utils.toArray(".steps-track").forEach(function (track) {
    var steps = Array.prototype.slice.call(track.querySelectorAll(".step"));
    var phone = window.matchMedia("(max-width: 767px)");
    track.classList.add("is-live");
    r5Jobs.push(function () {
      var r = track.getBoundingClientRect();
      // Desktop: the row fills while its top crosses 80% to 45% of the
      // screen. Phone: the stack is three screens tall, so the fill tracks
      // the stack itself, its top at 75% down to its bottom at 60%.
      var p = phone.matches
        ? Math.max(0, Math.min(1, (window.innerHeight * 0.75 - r.top) / (r.height + window.innerHeight * 0.15)))
        : rectProgress(track, 0.8, 0.45);
      var len = phone.matches ? r.height : r.width;
      track.style.setProperty("--p", p.toFixed(4));
      track.classList.toggle("is-done", p >= 0.999);
      steps.forEach(function (st) {
        var b = st.getBoundingClientRect();
        // +2% so the light is visibly AT the node when it lights.
        var node = Math.min(1, (phone.matches ? b.top - r.top : b.left - r.left) / (len || 1) + 0.02);
        st.classList.toggle("is-lit", p >= node);
      });
    });
  });

  /* R5 M31: pricing. One slow light crosses the plans as the row enters;
   * is-swept hides the band before and after, so the row rests clean. */
  gsap.utils.toArray(".pricing-row").forEach(function (row) {
    row.classList.add("is-live");
    r5Jobs.push(function () {
      var s = rectProgress(row, 0.9, 0.3);
      row.style.setProperty("--s", s.toFixed(4));
      row.classList.toggle("is-swept", s >= 0.999 || s <= 0.001);
    });
  });

  if (r5Jobs.length) {
    var r5Queued = false;
    var r5Run = function () { r5Queued = false; r5Jobs.forEach(function (j) { j(); }); };
    var r5Kick = function () { if (!r5Queued) { r5Queued = true; requestAnimationFrame(r5Run); } };
    window.addEventListener("scroll", r5Kick, { passive: true });
    window.addEventListener("resize", r5Kick);
    r5Run();
  }

  ScrollTrigger.refresh();

  // A reveal whose whole range clamps to scroll 0 (the group already sits
  // above the 72% line at load: pricing cards, systems bento on laptops and
  // phones) has start === end, and ScrollTrigger never advances a zero-length
  // scrub: the cards stayed at alpha 0 for the visit. Such a group is already
  // "arrived", so settle its tween at the end state, after every refresh.
  var settleArrived = function () {
    ScrollTrigger.getAll().forEach(function (t) {
      var el = t.trigger;
      if (t.animation && t.end <= t.start && el && typeof el.className === "string" && /(^|\s)cx-(stagger|left|right)(\s|$)/.test(el.className)) {
        t.animation.progress(1);
      }
    });
  };
  ScrollTrigger.addEventListener("refresh", settleArrived);
  settleArrived();
}

/* The load-in veil is lifted by an inline script right after its markup
 * in index.html, not here: this module only runs once gsap, ScrollTrigger
 * and Lenis have arrived, which on a throttled phone was seconds after
 * the page was readable (veil measured at 7.1 s, elevate 12-21). */

/* ---------------- phone: header follows the thumb ------------------ */
/* Scroll-position-bound, so the same offset always shows the same state,
 * up or down: the header slides out of the way as the hero pin engages
 * (the film gets the whole screen and the bar never sits over hero copy)
 * and settles back in over the last stretch of the pin. The hero headline
 * scramble that used to ride this trigger is cut (elevate 12-21, EFFECTS
 * M3): the headline is simply there, readable at once. */
if (!prefersReduced && touchUI) {
  (function () {
    var journey = document.getElementById("journey");
    if (!journey) return;
    var header = document.querySelector(".site-header");
    var menu = document.querySelector(".mobile-menu");
    var canvas = journey.querySelector(".ss-canvas");
    var HIDE_PX = 120, SHOW_PX = 160;
    // The pin is ~1,600 px with the toggle off-screen, so any deliberate
    // upward scroll brings the header back. Separate show/hide distances
    // (hysteresis) so a rubber-band bounce or a thumb wobble at the pin
    // edges cannot flicker it.
    var REVEAL_UP_PX = 24, REHIDE_DOWN_PX = 64;
    var nav = header && header.querySelector(".nav");
    var lastHeader = null, lastInert = null;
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

    ScrollTrigger.create({
      trigger: journey,
      start: "top top",
      end: function () { return "+=" + travel(); },
      invalidateOnRefresh: true,
      onUpdate: function (self) {
        paintHeader(self.progress, true);
      },
      onRefresh: function (self) {
        paintHeader(self.progress, false);
      },
    });
  })();
}
