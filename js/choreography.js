/* Word splitting for .cx-words headlines.
 *
 * Animation itself moved to js/motion-core.js (GSAP ScrollTrigger) on
 * 2026-08-07; this file now only prepares the DOM. It stays a classic
 * script so it runs BEFORE the deferred motion-core module, which needs
 * the .cx-word-inner spans to already exist.
 *
 * The two structural rules that matter (both learned as real bugs in
 * ~/freight-motion-site, not re-derived): the mask is inline-block, not
 * block, or every word lands on its own line; and the space between
 * words lives OUTSIDE the clipping mask, or overflow:hidden trims it
 * and the words weld together. */
(function () {
  var hosts = document.querySelectorAll(".cx-words");
  Array.prototype.forEach.call(hosts, function (host) {
    if (host.dataset.cxSplit) return;
    var text = host.textContent.trim();
    host.dataset.cxSplit = "1";
    host.textContent = "";
    text.split(/\s+/).forEach(function (word) {
      var outer = document.createElement("span");
      outer.className = "cx-word";
      var inner = document.createElement("span");
      inner.className = "cx-word-inner";
      inner.textContent = word;
      outer.appendChild(inner);
      host.appendChild(outer);
      host.appendChild(document.createTextNode(" "));
    });
  });
})();
