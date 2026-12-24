/*
 * world-route.js: where the camera and the S are, as pure functions of
 * scroll progress (round 3, w8).
 *
 * The cameras are w7's, not ours: assets/3d/shop-cameras.json holds the
 * exact Blender cameras every Cycles still was rendered from (hero, six
 * stations, street; a 1280 and a 390 set). Standing the live camera on the
 * same spot with the same lens is what lets a live frame and its still be
 * compared at all (FINAL-JUDGE-R2 "done when": six live crops beside the
 * Cycles renders of the same views).
 *
 * Keyframes: hero, s1..s6, then the M5 pull-back (up through the ceiling,
 * over the facade, down to the kerb) and the street view, where it stays
 * for the rest of the page (r2 defect 3: "the world stops halfway").
 */

// M5 pull-back, in the room's metres (README: ceiling 3.30-3.35 m, facade
// top 7.30 m at z -0.30..0). Not in the JSON because no still exists for
// them; each is placed so the path clears what it passes:
//  up1  still under the ceiling, tipping down over the room
//  up2  above the hidden ceiling: the shop seen like a model with its top off
//  over 9.0 m, 1.7 m over the facade top where the path crosses z = 0, so
//       the camera never passes through the wall (a blank-frame cause)
const PULL = {
  up1: { position: [-0.1, 2.85, -1.7], target: [0.1, 0.6, -3.4], fov: 64, shift: [0, 0] },
  up2: { position: [0.0, 6.4, -2.1], target: [0.0, 0.3, -2.9], fov: 62, shift: [0, 0] },
  // Aimed steeply back into the lit room, not at the facade: the facade's
  // back and top are unlit in the bake, and aimed at them the 390 frame
  // was a near-black wall (frame test p2: mean .0296 at k 9.01).
  over: { position: [0.1, 9.0, 0.9], target: [0.0, 0.6, -3.1], fov: 50, shift: [0, 0] },
};

export const KEYS = ["hero", "s1", "s2", "s3", "s4", "s5", "s6", "up1", "up2", "over", "street"];
export const CEILING_Y = 3.05; // above this the ceiling would cut the near plane: hide it

/** Build the rig for one tier ("1280" landscape or "390" portrait). */
export function makeRig(THREE, data, tier) {
  const cams = data.cameras;
  const pick = (k) => {
    if (PULL[k]) return PULL[k];
    if (k === "hero") return cams[tier];
    return cams[k + "-" + tier] || cams[k + "-1280"];
  };
  const frames = KEYS.map(pick);
  const v = (a) => new THREE.Vector3().fromArray(a);
  // Pull-back fovs are written for a 1280 frame; portrait widens them the
  // same way w7's 390 cameras widen theirs (54.2 -> 73.7 for the hero).
  const fovs = frames.map((f, i) => (PULL[KEYS[i]] && tier === "390" ? Math.min(78, f.fov * 1.3) : f.fov));
  const aspect0 = frames.map((f) => f.aspect || (tier === "390" ? 0.4621 : 1.6));
  // centripetal: no overshoot through a wall at the tight turns between
  // stations (s1 -> s2 goes from the counter out to the pavement).
  const cam = new THREE.CatmullRomCurve3(frames.map((f) => v(f.position)), false, "centripetal");
  const look = new THREE.CatmullRomCurve3(frames.map((f) => v(f.target)), false, "centripetal");

  // The S rides w7's route polyline: every segment of it was ray-tested
  // clear of geometry with >= 0.442 m to spare (s_route_min_clearance_m),
  // so an S kept ON the polyline can never cut into the chair back again
  // (r2 defect, pair 010). Station n's index = the route point nearest its S.
  const R = data.s_route.map(v);
  const nearest = (p) => {
    const q = v(p);
    let best = 0, bd = 1e9;
    R.forEach((r, i) => { const d = r.distanceToSquared(q); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const last = R.length - 1;
  // Portrait: w7 placed the S for each 390 still separately (s_390), some of
  // it off the polyline; the route point nearest that placement keeps the
  // S on the cleared route and as close to the still's spot as it can be.
  const st = data.stations.slice().sort((a, b) => a.n - b.n).map((s) => nearest(tier === "390" && s.s_390 ? s.s_390 : s.s));
  // After station 6 the S flies the route's last leg home to the hero spot
  // (route end = s_hero), so from the street it sits in the lit window.
  const sIdx = [0, ...st, (st[5] + last) / 2, last, last, last];
  // Portrait rests: w7 framed the S for each 390 still at s_390. Used at the
  // rest itself (blended back onto the route within 0.3 leg) only where that
  // spot is inside the room shell (x +-3.1, y < 3.2, z -5.5..0): w7's s2 and
  // s5 390 spots are above the ceiling / behind the back wall, and its 390
  // stills show no S there either. Each kept spot has >= 0.46 m clearance.
  const rest = data.stations.slice().sort((a, b) => a.n - b.n).map((s) => {
    const p = tier === "390" && s.s_390;
    if (!p || !s.s_390_in_frame || Math.abs(p[0]) > 3.1 || p[1] > 3.2 || p[2] < -5.5 || p[2] > 0) return null;
    return v(p);
  });
  const systems = data.stations.slice().sort((a, b) => a.n - b.n).map((s) => s.system);
  return { tier, cam, look, fovs, aspect0, shifts: frames.map((f) => f.shift || [0, 0]), R, sIdx, rest, systems, legs: KEYS.length - 1 };
}

/** k (0..legs, keyframe units) -> camera state, written into out. */
export function cameraAt(rig, k, out) {
  const u = k / rig.legs;
  rig.cam.getPoint(u, out.pos);
  rig.look.getPoint(u, out.look);
  const i = Math.min(rig.legs - 1, Math.floor(k));
  const f = k - i;
  out.fov = rig.fovs[i] + (rig.fovs[i + 1] - rig.fovs[i]) * f;
  out.aspect0 = rig.aspect0[i] + (rig.aspect0[i + 1] - rig.aspect0[i]) * f;
  out.sx = rig.shifts[i][0] + (rig.shifts[i + 1][0] - rig.shifts[i][0]) * f;
  out.sy = rig.shifts[i][1] + (rig.shifts[i + 1][1] - rig.shifts[i][1]) * f;
  return out;
}

/** S position on the polyline for keyframe units k. */
export function sAt(rig, k, out) {
  const i = Math.min(rig.legs - 1, Math.floor(k));
  const f = Math.min(1, Math.max(0, k - i));
  const x = rig.sIdx[i] + (rig.sIdx[i + 1] - rig.sIdx[i]) * f;
  const a = Math.min(rig.R.length - 1, Math.floor(x));
  const b = Math.min(rig.R.length - 1, a + 1);
  out.lerpVectors(rig.R[a], rig.R[b], x - a);
  const n = Math.round(k);
  const p = n >= 1 && n <= 6 ? rig.rest[n - 1] : null;
  if (p) {
    const d = Math.abs(k - n);
    if (d < 0.3) { const w = 1 - d / 0.3; out.lerp(p, w * w * (3 - 2 * w)); }
  }
  return out;
}

/**
 * Scroll marks for each keyframe, as fractions of maxScroll. Stations come
 * from the page ([data-station="1".."6"] tops, where each card is read);
 * the street view lands when the first street section ([data-world-street]
 * or section.street) is a quarter screen from the top; the pull-back fills
 * the scroll between station 6's first screen and that.
 */
export function readMarks(maxScroll) {
  const ih = window.innerHeight;
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  const m = KEYS.map(() => null);
  m[0] = 0;
  for (let n = 1; n <= 6; n++) {
    const el = document.querySelector('[data-station="' + n + '"]');
    if (el) m[n] = top(el) / maxScroll;
  }
  const streetEl = document.querySelector("[data-world-street]") || document.querySelector("section.street") || document.querySelector(".site-footer");
  const s6 = m[6] != null ? m[6] * maxScroll : maxScroll * 0.6;
  let street = streetEl ? top(streetEl) - ih * 0.25 : maxScroll * 0.85;
  // Never a pull-back shorter than one screen: faster than that it reads as
  // a cut, not a move.
  street = Math.min(maxScroll, Math.max(street, s6 + ih));
  const pullStart = s6 + ih * 0.35;
  const span = Math.max(1, street - pullStart);
  m[7] = (pullStart + span * 0.3) / maxScroll;
  m[8] = (pullStart + span * 0.62) / maxScroll;
  m[9] = (pullStart + span * 0.85) / maxScroll;
  m[10] = street / maxScroll;
  // Stations the page lacks are spaced evenly between their neighbours.
  for (let i = 1; i < m.length; i++) {
    if (m[i] !== null) continue;
    let j = i; while (m[j] === null) j++;
    for (let k = i; k < j; k++) m[k] = m[i - 1] + ((m[j] - m[i - 1]) * (k - i + 1)) / (j - i + 1);
  }
  for (let i = 1; i < m.length; i++) m[i] = Math.min(1, Math.max(m[i], m[i - 1]));
  return m;
}

function smootherstep(x) { return x * x * x * (x * (x * 6 - 15) + 10); }

// The camera holds still for this share of each end of a leg, so a station
// is a place you stop and read, not a point you sweep past.
const HOLD = 0.12;

/** progress 0..1 -> keyframe units 0..legs, resting at each mark. */
export function keyAt(p, marks) {
  const legs = marks.length - 1;
  if (p >= marks[legs]) return legs;
  let i = 0;
  while (i < legs - 1 && p >= marks[i + 1]) i++;
  const a = marks[i], b = marks[i + 1];
  let f = b > a ? (p - a) / (b - a) : 1;
  // Pull-back legs (7..10) are one continuous move: no rests inside it.
  const h = i >= 6 ? 0 : HOLD;
  f = Math.min(1, Math.max(0, (f - h) / (1 - 2 * h)));
  return i + (i >= 7 && i < legs - 1 ? f : smootherstep(f));
}
