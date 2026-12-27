/* /h16/ wow pass: one IntersectionObserver that toggles .is-vis on .w-io blocks (animations run on screen, pause off screen). No scroll, wheel or touch listener, no rAF, no canvas. */
(function () {
  var d = document, els = d.querySelectorAll(".w-io");
  if (!els.length) return;
  if (!("IntersectionObserver" in window)) { for (var i = 0; i < els.length; i++) els[i].classList.add("is-vis"); return; }
  var io = new IntersectionObserver(function (es) {
    for (var i = 0; i < es.length; i++) es[i].target.classList.toggle("is-vis", es[i].isIntersecting);
  }, { rootMargin: "80px 0px 80px 0px", threshold: 0 });
  for (var j = 0; j < els.length; j++) io.observe(els[j]);
})();
