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
 * Desktop: each label rides its piece. Phone: a still 2x3 set in reading order
 * (nothing film-bound: the film has scrolled away by the time the set is on
 * screen). Reduced motion: scroll-scrub never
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
  // README timeline, desktop frames: pieces unlock from frame 54 with a
  // 3-frame stagger across 180 frames. Phone plays the same beats over 90,
  // so progress (not frame number) is the shared clock. The labels are gone
  // by 0.57, before the camera flies into the ring (F92 on) and the pieces
  // they name rush off the edges of the frame.
  var LIFT_START = 53 / 179;
  var LIFT_STAGGER = 3 / 179;
  var FADE_IN = 0.04;
  var OUT_FROM = 0.52;
  var OUT_TO = 0.57;

  var phoneQuery = window.matchMedia("(max-width: 767px)");
  var poster = section.querySelector(".ss-poster");
  var anchors = null;
  var items = [];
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

  // R3 (12-21): R2 critics saw the names "float loosely around the broken
  // ring", one cut off under the nav bar at 50% of the film and "Smart
  // Automation" flush with the right edge at 1280. Three fixes, all here:
  // 1. A safe rect: under the header's measured bottom edge plus 16px, 32px
  //    clear of the right edge, 24px of the others.
  // 2. Each name's side is chosen by scoring all 8 compass placements over
  //    EVERY frame of its visible window (not the rest pose alone): outside
  //    the safe rect, over the visible copy, or over a name already placed
  //    costs; facing outward from the ring centre is preferred. The side is
  //    fixed for that layout, so a name never flips mid-scrub.
  // 3. A hairline leader from a lit point on the piece to its name, and a
  //    soft bloom on the piece as the name arrives: the name belongs to the
  //    piece instead of hovering near it.
  var LEAD = 30;                       // px from the piece point to the name box
  var DIRS = [[1, 0], [0.71, -0.71], [0, -1], [-0.71, -0.71], [-1, 0], [-0.71, 0.71], [0, 1], [0.71, 0.71]];
  var dirOf = [];                      // chosen DIRS index per label
  var chapters = Array.prototype.slice.call(section.querySelectorAll(".ss-copy"));
  // The chapter on screen now (opacity is written by js/scroll-scrub.js).
  function copyBox(rect) {
    for (var i = 0; i < chapters.length; i++) {
      if (parseFloat(chapters[i].style.opacity || "0") < 0.05) continue;
      var box = contentBox(chapters[i], rect);
      if (box) return box;
    }
    return null;
  }
  var layoutKey = "";

  function safeRect(rect) {
    var header = document.querySelector(".site-header");
    var top = 24;
    if (header) {
      var hb = header.getBoundingClientRect().bottom - rect.top;
      if (hb > 0) top = Math.max(top, hb + 16);
    }
    return { l: 24, t: top, r: rect.width - 32, b: rect.height - 24 };
  }

  function boxFor(x, y, w, h, d) {
    var dx = d[0], dy = d[1];
    var cx = x + dx * LEAD, cy = y + dy * LEAD;
    // The box's near edge (or corner) sits on the leader's end.
    var l = dx > 0.1 ? cx : dx < -0.1 ? cx - w : cx - w / 2;
    var t = dy > 0.1 ? cy : dy < -0.1 ? cy - h : cy - h / 2;
    return { l: l, t: t, r: l + w, b: t + h };
  }

  function overlap(a, b, pad) {
    var w = Math.min(a.r, b.r + pad) - Math.max(a.l, b.l - pad);
    var h = Math.min(a.b, b.b + pad) - Math.max(a.t, b.t - pad);
    return w > 0 && h > 0 ? w * h : 0;
  }

  function outside(a, s) {
    var w = a.r - a.l, h = a.b - a.t;
    var iw = Math.max(0, Math.min(a.r, s.r) - Math.max(a.l, s.l));
    var ih = Math.max(0, Math.min(a.b, s.b) - Math.max(a.t, s.t));
    return w * h - iw * ih;
  }

  function frameMap(rect) {
    var iw = (poster && poster.naturalWidth) || 1536;
    var ih = (poster && poster.naturalHeight) || 864;
    var s = Math.max(rect.width / iw, rect.height / ih);
    return { s: s, iw: iw, ih: ih, ox: (rect.width - iw * s) / 2, oy: (rect.height - ih * s) / 2 };
  }

  function toScreen(m, pt) { return [m.ox + pt[0] * m.iw * m.s, m.oy + pt[1] * m.ih * m.s]; }

  // The copy that is up at film position p: chapter 1 until its fade ends,
  // the systems heading after. Measured from layout, so it holds at any width.
  function chapterBoxAt(p, rect) {
    for (var i = 0; i < chapters.length; i++) {
      var from = parseFloat(chapters[i].getAttribute("data-from"));
      var to = parseFloat(chapters[i].getAttribute("data-to"));
      if (p < from || p > to + 0.05) continue;
      var box = contentBox(chapters[i], rect);
      if (box) return box;
    }
    return null;
  }

  function contentBox(chapter, rect) {
    var box = null;
    Array.prototype.forEach.call(chapter.children, function (kid) {
      var r = kid.getBoundingClientRect();
      if (!r.width || !r.height) return;
      box = box
        ? { l: Math.min(box.l, r.left), t: Math.min(box.t, r.top), r: Math.max(box.r, r.right), b: Math.max(box.b, r.bottom) }
        : { l: r.left, t: r.top, r: r.right, b: r.bottom };
    });
    return box && { l: box.l - rect.left, t: box.t - rect.top, r: box.r - rect.left, b: box.b - rect.top };
  }

  function chooseSides(rect) {
    // Font status in the key: a choice made with the fallback face's widths
    // is redone once Archivo lands.
    var key = Math.round(rect.width) + "x" + Math.round(rect.height) + (document.fonts ? document.fonts.status : "");
    if (key === layoutKey) return;
    layoutKey = key;
    var m = frameMap(rect), safe = safeRect(rect);
    var n = anchors.piece1.length;
    var lastFrame = Math.min(n - 1, Math.ceil(OUT_TO * (n - 1)));
    var placed = [];                    // placed[j][f] = box of label j at sample f
    var samples = [];
    for (var f = Math.floor(LIFT_START * (n - 1)); f <= lastFrame; f += 2) samples.push(f);
    var copyAt = samples.map(function (f) { return chapterBoxAt(f / (n - 1), rect); });
    for (var i = 0; i < 6; i++) {
      var track = anchors["piece" + (i + 1)];
      var w = items[i].offsetWidth, h = items[i].offsetHeight;
      var best = 0, bestCost = Infinity, bestBoxes = null;
      for (var d = 0; d < DIRS.length; d++) {
        var cost = 0, boxes = [];
        for (var k = 0; k < samples.length; k++) {
          var f2 = samples[k];
          if (pieceIn(i, f2 / (n - 1)) <= 0) { boxes.push(null); continue; }
          var c = toScreen(m, track[Math.min(f2, track.length - 1)]);
          var b = boxFor(c[0], c[1], w, h, DIRS[d]);
          boxes.push(b);
          cost += outside(b, safe) * 20;
          if (copyAt[k]) cost += overlap(b, copyAt[k], 16) * 20;
          for (var j = 0; j < placed.length; j++) if (placed[j][k]) cost += overlap(b, placed[j][k], 8) * 10;
          // Prefer pointing away from the ring's centre: the name reads as
          // a part callout, not a tag dropped on the S.
          var ctr = [0, 0];
          for (var q = 1; q <= 6; q++) {
            var cq = toScreen(m, anchors["piece" + q][Math.min(f2, anchors["piece" + q].length - 1)]);
            ctr[0] += cq[0] / 6; ctr[1] += cq[1] / 6;
          }
          var rx = c[0] - ctr[0], ry = c[1] - ctr[1], rl = Math.hypot(rx, ry) || 1;
          cost += (1 - (DIRS[d][0] * rx + DIRS[d][1] * ry) / rl) * 400;
        }
        if (cost < bestCost) { bestCost = cost; best = d; bestBoxes = boxes; }
      }
      dirOf[i] = best;
      placed.push(bestBoxes);
    }
  }

  // Runtime guard only (the choice above already avoids all three): slide
  // the box back inside the safe rect and off the visible copy.
  function settle(b, safe, copy) {
    var dx = 0, dy = 0;
    if (b.r > safe.r) dx = safe.r - b.r; else if (b.l < safe.l) dx = safe.l - b.l;
    if (b.b > safe.b) dy = safe.b - b.b; else if (b.t < safe.t) dy = safe.t - b.t;
    b = { l: b.l + dx, t: b.t + dy, r: b.r + dx, b: b.b + dy };
    if (copy && overlap(b, copy, 12)) {
      var up = copy.t - 12 - b.b;
      if (b.t + up >= safe.t) b = { l: b.l, t: b.t + up, r: b.r, b: b.b + up };
      else { var right = copy.r + 12 - b.l; b = { l: b.l + right, t: b.t, r: b.r + right, b: b.b }; }
    }
    return b;
  }

  // Each piece catches light as its name arrives: up to full in the label's
  // own fade-in, then settles to a low hold, so the six do not glow at once.
  function bloomAt(i, p) {
    var t0 = LIFT_START + i * LIFT_STAGGER;
    var rise = clamp01((p - t0) / FADE_IN);
    var fall = clamp01((p - t0 - FADE_IN) / 0.06);
    return rise * (1 - 0.6 * fall);
  }

  var leaderSvg = null, lines = [], dots = [], blooms = [];
  function buildMarks() {
    var NS = "http://www.w3.org/2000/svg";
    leaderSvg = document.createElementNS(NS, "svg");
    leaderSvg.setAttribute("class", "opening-leaders");
    leaderSvg.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 6; i++) {
      var b = document.createElement("div");
      b.className = "opening-bloom";
      b.setAttribute("aria-hidden", "true");
      list.parentNode.insertBefore(b, list);
      blooms.push(b);
      var ln = document.createElementNS(NS, "line");
      ln.setAttribute("class", "opening-leader");
      leaderSvg.appendChild(ln);
      lines.push(ln);
      var dt = document.createElementNS(NS, "circle");
      dt.setAttribute("class", "opening-dot");
      dt.setAttribute("r", "3");
      leaderSvg.appendChild(dt);
      dots.push(dt);
    }
    list.parentNode.insertBefore(leaderSvg, list);
  }

  function paintDesktop(pos, p) {
    // The engine draws frames with object-fit: cover, so map frame space to
    // canvas space the same way or labels drift off their pieces on any
    // aspect other than 16:9.
    var rect = canvas.getBoundingClientRect();
    chooseSides(rect);
    var m = frameMap(rect), safe = safeRect(rect);
    var out = outFade(p);
    var copy = out > 0 ? copyBox(rect) : null;
    for (var i = 0; i < 6; i++) {
      var track = anchors["piece" + (i + 1)];
      var c = toScreen(m, point(track, Math.min(pos, track.length - 1)));
      var o = pieceIn(i, p) * out;
      var el = items[i];
      el.style.opacity = o.toFixed(3);
      el.style.pointerEvents = o > 0.6 ? "auto" : "none";
      var b = settle(boxFor(c[0], c[1], el.offsetWidth, el.offsetHeight, DIRS[dirOf[i]]), safe, copy);
      el.style.transform = "translate3d(" + b.l.toFixed(1) + "px," + b.t.toFixed(1) + "px,0)";
      // Leader: piece point to the nearest point of the name's box.
      var ex = Math.max(b.l, Math.min(c[0], b.r)), ey = Math.max(b.t, Math.min(c[1], b.b));
      // A piece riding up under the nav bar keeps its name; its lit point
      // stops at the bar's edge instead of sitting on top of the bar.
      var under = c[1] < safe.t - 12;
      if (under) c = [c[0], safe.t - 12];
      lines[i].setAttribute("x1", c[0].toFixed(1)); lines[i].setAttribute("y1", c[1].toFixed(1));
      lines[i].setAttribute("x2", ex.toFixed(1)); lines[i].setAttribute("y2", ey.toFixed(1));
      lines[i].style.opacity = (o * 0.85).toFixed(3);
      dots[i].setAttribute("cx", c[0].toFixed(1)); dots[i].setAttribute("cy", c[1].toFixed(1));
      dots[i].style.opacity = under ? "0" : o.toFixed(3);
      blooms[i].style.opacity = (bloomAt(i, p) * out).toFixed(3);
      blooms[i].style.transform = "translate3d(" + c[0].toFixed(1) + "px," + c[1].toFixed(1) + "px,0)";
    }
  }

  // Phone: the list is a still set in reading order (css/opening.css); clear
  // anything the desktop path wrote if the width just crossed the breakpoint.
  function clearPhone() {
    list.style.opacity = "";
    list.style.pointerEvents = "";
    for (var i = 0; i < 6; i++) {
      items[i].style.opacity = "";
      items[i].style.transform = "";
      items[i].style.pointerEvents = "";
      if (blooms[i]) blooms[i].style.opacity = "0";
      if (lines[i]) { lines[i].style.opacity = "0"; dots[i].style.opacity = "0"; }
    }
    layoutKey = "";
  }

  function render() {
    if (!anchors) return;
    if (phoneQuery.matches) {
      clearPhone();
      return;
    }
    if (!last) return;
    // R7: scroll progress when the film sends it (the desktop splice makes
    // frame and progress part ways after F98); frame-derived otherwise.
    var p = last.p != null ? last.p : last.count > 1 ? last.pos / (last.count - 1) : 0;
    paintDesktop(last.pos, p);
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
        // Part number for the callout, drawn by CSS from the attribute so the
        // element's text stays exactly the system name (R3).
        li.setAttribute("data-n", "0" + (i + 1));
        list.appendChild(li);
        items.push(li);
      });
      buildMarks();
      list.hidden = false;
      section.classList.add("has-opening-labels");
      render();
    })
    .catch(function () {});
})();
