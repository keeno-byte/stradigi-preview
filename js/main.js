(function () {
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".mobile-menu");
  // iOS Safari only paints :active styles once a touchstart listener is
  // registered; without this the pressed states in css/base.css never
  // show on an iPhone. Passive and empty: it never touches scrolling.
  document.addEventListener("touchstart", function () {}, { passive: true });

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      // motion-core.js may have the header translated off-screen; it
      // listens for this and repaints synchronously, in this same frame.
      document.dispatchEvent(new CustomEvent("stradigi:menu", { detail: { open: open } }));
    });
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var reveals = document.querySelectorAll(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) {
      el.classList.add("is-visible");
    });
    return;
  }

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  reveals.forEach(function (el) {
    observer.observe(el);
  });
})();
