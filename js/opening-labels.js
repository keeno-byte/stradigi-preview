/* opening-labels.js — the six system names as live HTML over the opening film.
 *
 * Inert until the hero canvas carries data-anchors (see tools/blender/SWITCH.md).
 * The anchor file comes from tools/blender/opening.py: per piece, one [x, y]
 * per desktop frame, 0..1 of the rendered frame, origin top-left.
 *
 * Names are real text, never baked into frames (FGL O1/O2), so they stay crisp,
 * selectable and exactly as the source of truth spells them.
 *
 * Timing follows the frame scroll-scrub.js actually painted (its "ss:paint"
 * event), not raw scroll, so a label can never lead a film still loading.
 * Desktop: each label rides its piece. Phone: a fixed 2x3 set below the object,
 * each cell lighting as its piece lifts. Reduced motion: scroll-scrub never
 * paints, and CSS shows every label statically. Any failure: no labels. */
(function () {
  var canvas = document.querySelector(".scroll-scrub .ss-canvas[data-anchors]");
  if (!canvas || !window.fetch) return;
  var section = canvas.closest(".scroll-scrub");
  var list = section && section.querySelector(".opening-labels");
  if (!list) return;

  var NAMES = [
    "Growth Mentorship™",
    "Smart Automation™",
    "Authority Builder™",
    "Business Engine™",
    "Financial Clarity System™",
    "Productivity Powerhouse™",
  ];
  // README timeline, desktop frames: pieces unlock from frame 65 with a
  // 3.6-frame stagger across 180 frames. Phone plays the same beats over 90,
  // so progress (not frame number) is the shared clock.
  var LIFT_START = 64 / 179;
  var LIFT_STAGGER = 3.6 / 179;
  var FADE_IN = 0.04;
  var OUT_FROM = 0.63;
  var OUT_TO = 0.70;
  var GRID_IN_FROM = 0.32;

  var phoneQuery = window.matchMedia("(max-width: 767px)");
  var poster = section.querySelector(".ss-poster");
  var anchors = null;
  var items = [];
  var sides = [];
  var last = null;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function outFade(p) { return 1 - clamp01((p - OUT_FROM) / (OUT_TO - OUT_FROM)); }

  function pieceIn(i, p) { return clamp01((p - (LIFT_START + i * LIFT_STAGGER)) / FADE_IN); }

  function point(track, pos) {
    var lower = Math.max(0, Math.min(Math.floor(pos), track.length - 1));
    var upper = Math.min(lower + 1, track.length - 1);
    var f = pos - lower;
    return [
      track[lower][0] + (track[upper][0] - track[lower][0]) * f,
      track[lower][1] + (track[upper][1] - track[lower][1]) * f,
    ];
  }

  // Side of the ring each label hangs off, decided once from the rest pose so
  // a label never flips alignment mid-scrub.
  function computeSides() {
    var cx = 0, cy = 0;
    for (var i = 0; i < 6; i++) {
      cx += anchors["piece" + (i + 1)][0][0] / 6;
      cy += anchors["piece" + (i + 1)][0][1] / 6;
    }
    for (var j = 0; j < 6; j++) {
      var a = anchors["piece" + (j + 1)][0];
      var dx = a[0] - cx, dy = (a[1] - cy) * 9 / 16;
      if (Math.abs(dy) > Math.abs(dx)) sides[j] = dy < 0 ? "top" : "bottom";
      else sides[j] = dx < 0 ? "left" : "right";
      items[j].setAttribute("data-side", sides[j]);
    }
  }

  function paintDesktop(pos, p) {
    // The engine draws frames with object-fit: cover, so map frame space to
    // canvas space the same way or labels drift off their pieces on any
    // aspect other than 16:9.
    var rect = canvas.getBoundingClientRect();
    var iw = (poster && poster.naturalWidth) || 1536;
    var ih = (poster && poster.naturalHeight) || 864;
    var s = Math.max(rect.width / iw, rect.height / ih);
    var ox = (rect.width - iw * s) / 2, oy = (rect.height - ih * s) / 2;
    var out = outFade(p);
    for (var i = 0; i < 6; i++) {
      var track = anchors["piece" + (i + 1)];
      var pt = point(track, Math.min(pos, track.length - 1));
      var o = pieceIn(i, p) * out;
      var el = items[i];
      el.style.opacity = o.toFixed(3);
      el.style.pointerEvents = o > 0.6 ? "auto" : "none";
      el.style.transform = "translate3d(" + (ox + pt[0] * iw * s).toFixed(1) + "px," +
        (oy + pt[1] * ih * s).toFixed(1) + "px,0)";
    }
  }

  function paintPhone(p) {
    var o = clamp01((p - GRID_IN_FROM) / (LIFT_START - GRID_IN_FROM)) * outFade(p);
    list.style.opacity = o.toFixed(3);
    list.style.pointerEvents = o > 0.6 ? "auto" : "none";
    for (var i = 0; i < 6; i++) {
      var el = items[i];
      el.style.opacity = "";
      el.style.transform = "";
      el.style.pointerEvents = "";
      el.classList.toggle("is-lit", pieceIn(i, p) > 0.5);
    }
  }

  function render() {
    if (!anchors || !last) return;
    var p = last.count > 1 ? last.pos / (last.count - 1) : 0;
    if (phoneQuery.matches) {
      paintPhone(p);
    } else {
      list.style.opacity = "";
      list.style.pointerEvents = "";
      paintDesktop(last.pos, p);
    }
  }

  function valid(data) {
    if (!data || !data.desktop) return false;
    for (var i = 1; i <= 6; i++) {
      var t = data.desktop["piece" + i];
      if (!Array.isArray(t) || !t.length || !Array.isArray(t[0]) || t[0].length < 2) return false;
    }
    return true;
  }

  canvas.addEventListener("ss:paint", function (e) {
    last = e.detail;
    render();
  });

  fetch(canvas.getAttribute("data-anchors"))
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) {
      if (!valid(data)) return;
      anchors = data.desktop;
      NAMES.forEach(function (name, i) {
        var li = document.createElement("li");
        li.className = "opening-label";
        li.setAttribute("data-piece", String(i + 1));
        li.textContent = name;
        list.appendChild(li);
        items.push(li);
      });
      computeSides();
      list.hidden = false;
      section.classList.add("has-opening-labels");
      render();
    })
    .catch(function () {});
})();
