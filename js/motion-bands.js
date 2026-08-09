/* motion-bands.js — the two 3D set pieces, scroll-scrubbed.
 *
 * Technique D lineage (superbrain-website-creation-sop.md §Phase 2):
 * orthographic side-elevation vehicles built from Three.js primitives,
 * position bound to scroll — the approach proven in
 * ~/freight-motion-site (our own reference build). Primitives, not
 * GLTFs: no asset pipeline, no download weight, full control of the
 * proportions that carry the read.
 *
 * Scenes, selected by data-scene on a .band3d host:
 *   "plane" — a jet crossing the band on a climbing path (enters low,
 *             exits high: the growth line), over a ghost wordmark.
 *   "crane" — a tower crane assembling six glowing blocks into a wall
 *             while the six system names light up in sync. Pinned scrub.
 *
 * Obligations carried from the SOP: device-tier fallback (no WebGL =
 * band renders without 3D, content stays), prefers-reduced-motion
 * (final state, no scrub), renderer disposal on pagehide. */
import * as THREE from "../assets/vendor/three.module.min.js";
import { gsap } from "../assets/vendor/gsap-index.js";
import { ScrollTrigger } from "../assets/vendor/ScrollTrigger.js";

gsap.registerPlugin(ScrollTrigger);

var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var lowTier = (navigator.hardwareConcurrency || 4) <= 4 || window.innerWidth < 900;

function webglOK() {
  var c = document.createElement("canvas");
  return !!(c.getContext("webgl2") || c.getContext("webgl"));
}

function makeRenderer(mount) {
  var r = new THREE.WebGLRenderer({ antialias: !lowTier, alpha: true });
  r.setSize(mount.clientWidth, mount.clientHeight);
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowTier ? 1 : 2));
  mount.appendChild(r.domElement);
  return r;
}

function disposeScene(scene, renderer) {
  scene.traverse(function (o) {
    if (o.isMesh || o.isLine) {
      if (o.geometry) o.geometry.dispose();
      var m = o.material;
      (Array.isArray(m) ? m : [m]).forEach(function (mat) {
        if (mat && mat.map) mat.map.dispose();
        if (mat) mat.dispose();
      });
    }
  });
  renderer.dispose();
}

/* ------------------------------ plane ------------------------------ */

function buildPlane() {
  var g = new THREE.Group();
  var shell = new THREE.MeshStandardMaterial({ color: "#e9ebef", roughness: 0.45, metalness: 0.15 });
  var belly = new THREE.MeshStandardMaterial({ color: "#9aa3b2", roughness: 0.5, metalness: 0.2 });
  var brand = new THREE.MeshStandardMaterial({ color: "#1d5fbf", roughness: 0.4, metalness: 0.2 });
  var accent = new THREE.MeshStandardMaterial({ color: "#3fbe73", roughness: 0.4, metalness: 0.2 });
  var glass = new THREE.MeshStandardMaterial({ color: "#1b2330", roughness: 0.2, metalness: 0.6 });

  // Fuselage: cylinder + nose + tail cones, lying along X.
  var fus = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 6.4, 24), shell);
  fus.rotation.z = Math.PI / 2;
  g.add(fus);

  var nose = new THREE.Mesh(new THREE.SphereGeometry(0.52, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), shell);
  nose.rotation.z = -Math.PI / 2;
  nose.position.x = 3.2;
  g.add(nose);

  var tail = new THREE.Mesh(new THREE.ConeGeometry(0.52, 1.6, 20), shell);
  tail.rotation.z = Math.PI / 2;
  tail.position.x = -4.0;
  g.add(tail);

  // Belly stripe
  var stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.525, 0.525, 5.4, 24, 1, false, Math.PI * 1.08, Math.PI * 0.84), belly);
  stripe.rotation.z = Math.PI / 2;
  g.add(stripe);

  // Cockpit windscreen
  var screen = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.98), glass);
  screen.position.set(2.55, 0.22, 0);
  g.add(screen);

  // Cabin window strip
  var winStrip = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.13, 1.045), glass);
  winStrip.position.set(-0.15, 0.16, 0);
  g.add(winStrip);

  // Main wing (side elevation shows the near wing swept back)
  var wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(-2.5, -0.9);
  wingShape.lineTo(-3.3, -0.9);
  wingShape.lineTo(-1.0, 0);
  wingShape.lineTo(0, 0);
  var wing = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.09, bevelEnabled: false }), brand);
  wing.position.set(0.9, -0.18, 0.05);
  g.add(wing);

  // Engine pod under wing
  var pod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 1.15, 18), belly);
  pod.rotation.z = Math.PI / 2;
  pod.position.set(0.35, -0.85, 0.35);
  g.add(pod);
  var intake = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.05, 10, 22), brand);
  intake.rotation.y = Math.PI / 2;
  intake.position.set(0.95, -0.85, 0.35);
  g.add(intake);

  // Tail fin, brand blue with green flash
  var finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-1.5, 0);
  finShape.lineTo(-2.2, 1.6);
  finShape.lineTo(-1.5, 1.6);
  finShape.lineTo(0, 0);
  var fin = new THREE.Mesh(new THREE.ExtrudeGeometry(finShape, { depth: 0.08, bevelEnabled: false }), brand);
  fin.position.set(-2.5, 0.4, -0.04);
  g.add(fin);
  var flash = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.1), accent);
  flash.position.set(-3.6, 1.55, 0);
  flash.rotation.z = 0.42;
  g.add(flash);

  // Horizontal stabilizer
  var stabShape = new THREE.Shape();
  stabShape.moveTo(0, 0);
  stabShape.lineTo(-1.1, -0.34);
  stabShape.lineTo(-1.55, -0.34);
  stabShape.lineTo(-0.7, 0);
  stabShape.lineTo(0, 0);
  var stab = new THREE.Mesh(new THREE.ExtrudeGeometry(stabShape, { depth: 0.07, bevelEnabled: false }), shell);
  stab.position.set(-3.05, 0.32, 0.02);
  g.add(stab);

  return g;
}

function planeScene(host) {
  var mount = host.querySelector(".band3d-stage");
  if (!mount) return;

  var scene = new THREE.Scene();
  var FRUSTUM = 8;
  var aspect = mount.clientWidth / mount.clientHeight;
  var camera = new THREE.OrthographicCamera(
    (-FRUSTUM * aspect) / 2, (FRUSTUM * aspect) / 2, FRUSTUM / 2, -FRUSTUM / 2, 0.1, 100
  );
  // Slightly off dead-side so the fuselage catches light.
  camera.position.set(2, 1.2, 20);
  camera.lookAt(0, 0, 0);

  var renderer = makeRenderer(mount);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x1a2233, 1.4));
  var key = new THREE.DirectionalLight(0xffffff, 1.9);
  key.position.set(5, 8, 9);
  scene.add(key);
  var rim = new THREE.DirectionalLight(0x8fb6ec, 0.8);
  rim.position.set(-7, 3, 6);
  scene.add(rim);

  // The climb path, drawn as a dashed line the plane rides along.
  var half = (FRUSTUM * aspect) / 2;
  var pathPts = [];
  for (var i = 0; i <= 40; i++) {
    var t = i / 40;
    pathPts.push(new THREE.Vector3(
      -half * 1.35 + t * half * 2.7,
      -1.7 + t * 2.9 + Math.sin(t * Math.PI) * 0.25,
      -1.2
    ));
  }
  var pathGeo = new THREE.BufferGeometry().setFromPoints(pathPts);
  var pathMat = new THREE.LineDashedMaterial({ color: 0x4e8ce8, dashSize: 0.28, gapSize: 0.2, transparent: true, opacity: 0.45 });
  var path = new THREE.Line(pathGeo, pathMat);
  path.computeLineDistances();
  scene.add(path);

  var plane = buildPlane();
  var planeScale = lowTier ? 0.5 : 0.62;
  plane.scale.setScalar(planeScale);
  scene.add(plane);

  function place(t) {
    // Same curve as the path line.
    var x = -half * 1.35 + t * half * 2.7;
    var y = -1.7 + t * 2.9 + Math.sin(t * Math.PI) * 0.25;
    plane.position.set(x, y, 0);
    // Pitch follows the climb gradient.
    var dy = 2.9 / (half * 2.7) + Math.cos(t * Math.PI) * Math.PI * 0.25 / (half * 2.7);
    plane.rotation.z = Math.atan2(dy, 1) * 2.1;
  }

  var frame = 0;
  function render() {
    frame = requestAnimationFrame(render);
    renderer.render(scene, camera);
  }
  render();

  if (reduced) {
    place(0.55);
  } else {
    var prog = { t: -0.06 };
    place(prog.t);
    gsap.to(prog, {
      t: 1.06,
      ease: "none",
      scrollTrigger: {
        trigger: host,
        start: "top bottom",
        end: "bottom top",
        scrub: 0.7,
      },
      onUpdate: function () { place(prog.t); },
    });
  }

  function onResize() {
    var a = mount.clientWidth / mount.clientHeight;
    camera.left = (-FRUSTUM * a) / 2;
    camera.right = (FRUSTUM * a) / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(mount.clientWidth, mount.clientHeight);
  }
  window.addEventListener("resize", onResize);
  window.addEventListener("pagehide", function () {
    cancelAnimationFrame(frame);
    disposeScene(scene, renderer);
  }, { once: true });
}

/* ------------------------------ crane ------------------------------ */

function buildCrane(scene) {
  var steel = new THREE.MeshStandardMaterial({ color: "#d9a13c", roughness: 0.5, metalness: 0.3 });
  var dark = new THREE.MeshStandardMaterial({ color: "#3a4658", roughness: 0.55, metalness: 0.25 });
  var cabMat = new THREE.MeshStandardMaterial({ color: "#4a5a72", roughness: 0.35, metalness: 0.4 });

  var crane = new THREE.Group();

  // Base pad + mast: lattice suggested with alternating thin boxes.
  var pad = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.24, 1.2), dark);
  pad.position.set(0, -3.4, 0);
  crane.add(pad);

  var MAST_H = 6.2;
  for (var s = 0; s < 14; s++) {
    var y = -3.2 + (s * MAST_H) / 14;
    var rail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), steel);
    rail.position.set(0, y, 0);
    crane.add(rail);
    var diag = new THREE.Mesh(new THREE.BoxGeometry(0.05, MAST_H / 14 + 0.12, 0.05), steel);
    diag.position.set(s % 2 ? 0.22 : -0.22, y + MAST_H / 28, 0.2);
    diag.rotation.z = s % 2 ? 0.5 : -0.5;
    crane.add(diag);
  }
  [-0.24, 0.24].forEach(function (dx) {
    [-0.24, 0.24].forEach(function (dz) {
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, MAST_H, 0.07), steel);
      leg.position.set(dx, -3.2 + MAST_H / 2, dz);
      crane.add(leg);
    });
  });

  var topY = -3.2 + MAST_H;

  // Operator cab
  var cab = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.6), cabMat);
  cab.position.set(0.42, topY + 0.28, 0);
  crane.add(cab);

  // Jib (working arm, to the right) + counter-jib (left)
  var JIB_LEN = 7.2;
  var jib = new THREE.Mesh(new THREE.BoxGeometry(JIB_LEN, 0.12, 0.3), steel);
  jib.position.set(JIB_LEN / 2 + 0.3, topY + 0.62, 0);
  crane.add(jib);
  for (var j = 0; j < 12; j++) {
    var seg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), steel);
    seg.position.set(0.7 + j * 0.58, topY + 0.45, 0);
    seg.rotation.z = j % 2 ? 0.6 : -0.6;
    crane.add(seg);
  }
  var cjib = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.3), steel);
  cjib.position.set(-1.5, topY + 0.62, 0);
  crane.add(cjib);
  var weight = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.8, 0.6), dark);
  weight.position.set(-2.45, topY + 0.15, 0);
  crane.add(weight);

  // Apex + tie bars
  var apex = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.1, 4), steel);
  apex.position.set(0, topY + 1.25, 0);
  crane.add(apex);
  [[JIB_LEN * 0.75 + 0.3, topY + 0.68], [-2.3, topY + 0.68]].forEach(function (pt) {
    var dx = pt[0], dy = topY + 1.7 - pt[1];
    var len = Math.sqrt(dx * dx + dy * dy);
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), dark);
    bar.position.set(pt[0] / 2, pt[1] + dy / 2, 0);
    bar.rotation.z = Math.atan2(dx, dy);
    crane.add(bar);
  });

  scene.add(crane);

  // Trolley + hoist cable + hook: the moving parts.
  var trolley = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.4), dark);
  trolley.position.set(2, topY + 0.5, 0);
  scene.add(trolley);

  var cableMat = new THREE.MeshBasicMaterial({ color: 0x9aa3b2 });
  var cable = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), cableMat);
  scene.add(cable);

  var hook = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), steel);
  scene.add(hook);

  return { trolley: trolley, cable: cable, hook: hook, topY: topY, jibLen: JIB_LEN };
}

function craneScene(host) {
  var mount = host.querySelector(".band3d-stage");
  var pinEl = host.querySelector(".band3d-pin");
  var labels = Array.prototype.slice.call(host.querySelectorAll(".crane-systems li"));
  if (!mount) return;

  var scene = new THREE.Scene();
  var FRUSTUM = window.innerWidth < 640 ? 13 : 10;
  var aspect = mount.clientWidth / mount.clientHeight;
  var camera = new THREE.OrthographicCamera(
    (-FRUSTUM * aspect) / 2, (FRUSTUM * aspect) / 2, FRUSTUM / 2, -FRUSTUM / 2, 0.1, 100
  );
  camera.position.set(2.2, 1.6, 20);
  camera.lookAt(window.innerWidth < 640 ? 2.2 : 0.8, 0.2, 0);

  var renderer = makeRenderer(mount);

  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x141b28, 1.35));
  var key = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(6, 9, 8);
  scene.add(key);
  var rim = new THREE.DirectionalLight(0x8fb6ec, 0.7);
  rim.position.set(-8, 4, 5);
  scene.add(rim);

  // Ground line
  var ground = new THREE.Mesh(
    new THREE.BoxGeometry(30, 0.06, 3),
    new THREE.MeshStandardMaterial({ color: "#1b2536", roughness: 0.9 })
  );
  ground.position.y = -3.55;
  scene.add(ground);

  var parts = buildCrane(scene);

  // The six system blocks: 2 columns x 3 rows wall, brand tints.
  var tints = ["#1d5fbf", "#3fbe73", "#123e7a", "#4e8ce8", "#147a3d", "#0b2a55"];
  var BW = 1.7, BH = 1.05, GAP = 0.14;
  var stackX0 = 3.4, stackY0 = -3.4 + 0.03 + BH / 2 + 0.12;
  var slots = [];
  for (var r = 0; r < 3; r++) for (var c = 0; c < 2; c++) {
    slots.push({ x: stackX0 + c * (BW + GAP), y: stackY0 + r * (BH + GAP) });
  }

  var blocks = tints.map(function (tint, i) {
    var mat = new THREE.MeshStandardMaterial({
      color: tint, roughness: 0.42, metalness: 0.18,
      emissive: tint, emissiveIntensity: 0,
    });
    var b = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, 1.1), mat);
    b.visible = false;
    scene.add(b);
    return b;
  });

  var pickup = { x: 0.9, y: -3.4 + BH / 2 + 0.15 };
  var liftY = parts.topY - 0.6;

  function setHoist(x, cableTop, cableBottom) {
    parts.trolley.position.x = x;
    var len = Math.max(cableTop - cableBottom, 0.05);
    parts.cable.scale.y = len;
    parts.cable.position.set(x, cableTop - len / 2, 0);
    parts.hook.position.set(x, cableBottom - 0.12, 0);
  }

  function apply(p) {
    // Six phases, one per block, plus a short outro for the hook.
    var per = 1 / 6;
    blocks.forEach(function (b, i) {
      var lo = i * per;
      var t = Math.max(0, Math.min((p - lo) / per, 1));
      var slot = slots[i];
      if (t <= 0) { b.visible = false; return; }
      b.visible = true;
      var placedGlow = 0.32;
      if (t < 0.18) {
        // Rise from the pickup zone to lift height.
        var k = t / 0.18;
        b.position.set(pickup.x, pickup.y + (liftY - pickup.y) * k, 0);
        b.material.emissiveIntensity = 0.55;
        if (i === Math.floor(p / per)) setHoist(pickup.x, parts.topY + 0.45, b.position.y + BH / 2);
      } else if (t < 0.62) {
        // Carry across to the slot column.
        var k2 = (t - 0.18) / 0.44;
        var e = k2 < 0.5 ? 2 * k2 * k2 : 1 - Math.pow(-2 * k2 + 2, 2) / 2;
        var x = pickup.x + (slot.x - pickup.x) * e;
        b.position.set(x, liftY, 0);
        b.material.emissiveIntensity = 0.55;
        if (i === Math.floor(p / per)) setHoist(x, parts.topY + 0.45, liftY + BH / 2);
      } else if (t < 0.92) {
        // Lower onto the slot.
        var k3 = (t - 0.62) / 0.3;
        var y = liftY + (slot.y - liftY) * (1 - Math.pow(1 - k3, 2));
        b.position.set(slot.x, y, 0);
        b.material.emissiveIntensity = 0.55;
        if (i === Math.floor(p / per)) setHoist(slot.x, parts.topY + 0.45, y + BH / 2);
      } else {
        // Placed: settle the glow down to its resting state.
        b.position.set(slot.x, slot.y, 0);
        b.material.emissiveIntensity = placedGlow + (0.55 - placedGlow) * (1 - (t - 0.92) / 0.08);
      }
      if (labels[i]) labels[i].classList.toggle("is-placed", t >= 0.92);
    });
    // Park the hook when everything is placed.
    if (p >= 1 - 0.001) setHoist(2.2, parts.topY + 0.45, parts.topY - 0.4);
  }

  var frame = 0;
  function render() {
    frame = requestAnimationFrame(render);
    renderer.render(scene, camera);
  }
  render();

  if (reduced || !pinEl) {
    apply(1);
    labels.forEach(function (l) { l.classList.add("is-placed"); });
  } else {
    apply(0);
    ScrollTrigger.create({
      trigger: host,
      start: "top top",
      end: "+=1500",
      pin: pinEl,
      pinSpacing: true,
      anticipatePin: 1,
      scrub: true,
      invalidateOnRefresh: true,
      onUpdate: function (self) { apply(self.progress); },
    });
  }

  function onResize() {
    var a = mount.clientWidth / mount.clientHeight;
    camera.left = (-FRUSTUM * a) / 2;
    camera.right = (FRUSTUM * a) / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(mount.clientWidth, mount.clientHeight);
  }
  window.addEventListener("resize", onResize);
  window.addEventListener("pagehide", function () {
    cancelAnimationFrame(frame);
    disposeScene(scene, renderer);
  }, { once: true });
}

/* ------------------------------ boot ------------------------------- */

if (webglOK()) {
  document.querySelectorAll(".band3d").forEach(function (host) {
    var kind = host.getAttribute("data-scene");
    if (kind === "plane") planeScene(host);
    else if (kind === "crane") craneScene(host);
  });
  // New pinned/scrubbed ranges change the page length.
  ScrollTrigger.refresh();
} else {
  document.documentElement.classList.add("no-webgl");
}
