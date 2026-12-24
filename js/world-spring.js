/*
 * world-spring.js: M2 "the shop has weight" (CONCEPT.md s2 M2).
 *
 * Every hanging thing in the shop (the sign on its bracket, each pendant
 * lamp on its cord) is a damped pendulum whose pivot is shoved by the
 * scroll VELOCITY, never by the scroll position. So a flick swings it, it
 * overshoots, and it keeps rocking for a beat after the page has stopped:
 * the "what kept moving?" answer the critic asks for. The DOM is never
 * touched here; text cannot move because nothing in this file can reach it.
 *
 * Pure maths, no three.js, so the harness can drive it without WebGL.
 */

// The concept's nausea ceiling. A hard clamp on the OUTPUT angle, not just
// the drive, because an underdamped spring overshoots its target by design
// and a 6 degree target would otherwise peak near 9.
export const MAX_SWING = (6 * Math.PI) / 180;

// px/s of scroll that asks for the full 6 degrees. 2400 px/s is a firm
// trackpad flick or a phone fling; ordinary reading scroll (300-600 px/s)
// then leans things 1-1.5 degrees, which reads as weight rather than wind.
const FULL_SWING_VELOCITY = 2400;

// Velocity is smoothed before it drives anything: wheel events arrive as
// 100 px steps, so raw per-frame velocity is a comb of spikes that would
// make the lamps buzz instead of swing. 0.12 s time constant.
const VELOCITY_TAU = 0.12;

/**
 * One hanging object. `length` (metres of cord) sets the natural period the
 * way a real pendulum's does, w = sqrt(g / L), so a long lamp cord swings
 * visibly slower than the short sign bracket and the room never moves in
 * lockstep (lockstep is what makes it read as a camera shake, not weight).
 */
export function makePendulum(length, damping) {
  const omega = Math.sqrt(9.81 / Math.max(0.2, length));
  return {
    omega,
    // Damping ratio well under 1 = overshoot. 0.28 overshoots by ~40 % (one
    // clear swing back past centre, a smaller second) and is visibly still
    // within ~3 s of a stop; 0.18 was tried and rocked for 5 s+, which read
    // as the room being unstable rather than the lamps being heavy.
    zeta: damping == null ? 0.28 : damping,
    angle: 0,
    vel: 0,
  };
}

export function createVelocityProbe() {
  let lastY = null;
  let v = 0;
  return {
    /** Feed the current scrollY each frame; returns smoothed px/s. */
    sample(scrollY, dt) {
      if (lastY === null || dt <= 0) {
        lastY = scrollY;
        return v;
      }
      // A jump bigger than a screen in one frame is a teleport (End key,
      // anchor link, resize reflow), not motion with momentum: do not let it
      // slam every lamp to the stop.
      let raw = (scrollY - lastY) / dt;
      if (Math.abs(scrollY - lastY) > (typeof innerHeight === "number" ? innerHeight : 800)) raw = 0;
      lastY = scrollY;
      const a = 1 - Math.exp(-dt / VELOCITY_TAU);
      v += (raw - v) * a;
      if (Math.abs(v) < 0.5) v = 0;
      return v;
    },
    get value() { return v; },
    reset() { lastY = null; v = 0; },
  };
}

/**
 * Advance one pendulum. The drive is a target lean proportional to
 * velocity (scrolling down = the shop slides up past you, so hanging things
 * trail behind, leaning against the travel). When velocity drops to zero
 * the target snaps back to 0 and the spring's own momentum carries it past
 * centre: that is the overshoot.
 * Semi-implicit Euler, sub-stepped so a 50 ms phone frame stays stable.
 */
export function stepPendulum(p, velocity, dt) {
  const target = Math.max(-1, Math.min(1, -velocity / FULL_SWING_VELOCITY)) * MAX_SWING;
  const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
  const h = Math.min(dt, 0.1) / steps; // 0.1 cap: a backgrounded tab must not fling
  const k = p.omega * p.omega;
  const c = 2 * p.zeta * p.omega;
  for (let i = 0; i < steps; i++) {
    const acc = -k * (p.angle - target) - c * p.vel;
    p.vel += acc * h;
    p.angle += p.vel * h;
    if (p.angle > MAX_SWING) { p.angle = MAX_SWING; if (p.vel > 0) p.vel = 0; }
    else if (p.angle < -MAX_SWING) { p.angle = -MAX_SWING; if (p.vel < 0) p.vel = 0; }
  }
  return p.angle;
}

/** True when nothing is visibly moving, so the render loop may go idle. */
export function isAtRest(p) {
  // 0.1 degree: below a pixel of lamp travel at any station distance.
  return Math.abs(p.angle) < 0.0017 && Math.abs(p.vel) < 0.005;
}
