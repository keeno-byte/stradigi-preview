/* Interactive 3D mark viewer — the closing brand moment. The journey
 * opens with the sculpture as film (scroll-scrub hero); the page closes
 * with the same sculpture as a real 3D object in the visitor's hands.
 * Per the website motion source material (yt-IR1tzLU-r_4): image ->
 * image-to-3D -> GLB -> cursor-driven interactive model.
 *
 * Loaded as an ES module. Everything heavy (three.js, the GLB) loads
 * only when the section approaches the viewport. Fallbacks: the static
 * .mark3d-fallback img stays visible when reduced-motion is set, WebGL
 * is unavailable, or anything in the pipeline fails.
 *
 * Technique D obligations (superbrain-website-creation-sop): WebGL
 * probe + static fallback, GPU disposal on pagehide, and the whole
 * module is skipped under prefers-reduced-motion. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var host = document.getElementById("mark3d");
  if (!host || reduceMotion) return;

  function webglAvailable() {
    try {
      var c = document.createElement("canvas");
      return !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch (e) {
      return false;
    }
  }
  if (!webglAvailable()) return;

  var started = false;
  // Kept current by the observer below for the page's whole life, not
  // just the first entry: the viewer's loop only runs while this is true.
  var inView = !("IntersectionObserver" in window);
  var onViewChange = null;

  function start() {
    if (started) return;
    started = true;

    Promise.all([
      import("../assets/vendor/three.module.min.js"),
      import("../assets/vendor/GLTFLoader.js"),
    ]).then(function (mods) {
      var THREE = mods[0];
      var GLTFLoader = mods[1].GLTFLoader;
      initViewer(THREE, GLTFLoader);
    }).catch(function () {
      /* fallback image simply stays visible */
    });
  }

  function initViewer(THREE, GLTFLoader) {
    var renderer, scene, camera, model, rafId = null;
    var targetRotY = 0, targetRotX = 0;
    var velY = 0;
    var IDLE_SPIN = 0.0035;
    var dragging = false;
    var lastX = 0, lastY = 0;
    var pointerInside = false;

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 3.2);

    scene.add(new THREE.AmbientLight(0x8fb6ec, 0.55));
    var key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(2.5, 3, 4);
    scene.add(key);
    var rimBlue = new THREE.DirectionalLight(0x1d5fbf, 2.2);
    rimBlue.position.set(-4, 1, -2);
    scene.add(rimBlue);
    var rimGreen = new THREE.DirectionalLight(0x9fd8b0, 0.7);
    rimGreen.position.set(3, -2, -3);
    scene.add(rimGreen);

    function size() {
      var rect = host.getBoundingClientRect();
      var w = Math.max(rect.width, 1);
      var h = Math.max(rect.height, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    new GLTFLoader().load(
      host.getAttribute("data-glb"),
      function (gltf) {
        model = gltf.scene;
        // center and normalize scale so the mark fills the stage
        var box = new THREE.Box3().setFromObject(model);
        var center = box.getCenter(new THREE.Vector3());
        var sphere = box.getBoundingSphere(new THREE.Sphere());
        model.position.sub(center);
        var s = 1.25 / sphere.radius;
        model.scale.setScalar(s);
        var pivot = new THREE.Group();
        pivot.add(model);
        scene.add(pivot);
        model = pivot;

        size();
        renderer.domElement.className = "mark3d-canvas";
        host.appendChild(renderer.domElement);
        host.classList.add("is-live");
        wire();
        onViewChange = syncLoop;
        document.addEventListener("visibilitychange", syncLoop);
        syncLoop();
      },
      undefined,
      function () { /* fallback image stays */ }
    );

    // A full-DPR antialiased scene left spinning off-screen costs GPU and
    // battery for the rest of the visit, so the loop stops outright while
    // the section is out of range or the tab is hidden. The idle spin
    // simply resumes from where it froze.
    function running() { return inView && !document.hidden; }
    function syncLoop() {
      if (running()) {
        if (rafId === null) rafId = requestAnimationFrame(tick);
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function tick() {
      if (!dragging) {
        if (Math.abs(velY) > 0.0001) {
          // inertia from the last drag, decaying
          targetRotY += velY;
          velY *= 0.95;
        } else if (!pointerInside) {
          targetRotY += IDLE_SPIN;
        }
      }
      model.rotation.y += (targetRotY - model.rotation.y) * 0.12;
      model.rotation.x += (targetRotX - model.rotation.x) * 0.12;
      renderer.render(scene, camera);
      rafId = running() ? requestAnimationFrame(tick) : null;
    }

    function wire() {
      var el = renderer.domElement;
      // Touch intent lock. A finger landing on the mark is usually on its
      // way down the page, so a touch does NOT grab on pointerdown the way
      // a mouse does. It waits for INTENT_PX of travel: mostly sideways
      // and it becomes a spin; mostly vertical and this handler lets go
      // for the rest of the gesture, so the browser's pan-y (see
      // css/interactive.css) scrolls the page untouched.
      var INTENT_PX = 8;
      var touchPending = false, touchStartX = 0, touchStartY = 0;

      function grab(e) {
        dragging = true;
        velY = 0;
        lastX = e.clientX;
        lastY = e.clientY;
        el.setPointerCapture(e.pointerId);
        host.classList.add("is-grabbing");
      }

      el.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "touch") {
          touchPending = true;
          touchStartX = e.clientX;
          touchStartY = e.clientY;
          return;
        }
        grab(e);
      });
      el.addEventListener("pointermove", function (e) {
        if (touchPending) {
          var ix = Math.abs(e.clientX - touchStartX);
          var iy = Math.abs(e.clientY - touchStartY);
          if (ix < INTENT_PX && iy < INTENT_PX) return;
          touchPending = false;
          if (ix <= iy) return; // vertical: the page owns this gesture
          grab(e);
          return;
        }
        if (dragging && e.pointerType === "touch") {
          // A thumb spin is a spin: the sideways component turns the
          // mark, any vertical wobble in the same stroke is ignored so
          // the object never pitches under a horizontal swipe.
          var tdx = e.clientX - lastX;
          lastX = e.clientX;
          lastY = e.clientY;
          targetRotY += tdx * 0.008;
          velY = tdx * 0.008;
          return;
        }
        if (dragging) {
          var dx = e.clientX - lastX;
          var dy = e.clientY - lastY;
          lastX = e.clientX;
          lastY = e.clientY;
          targetRotY += dx * 0.008;
          velY = dx * 0.008;
          targetRotX = Math.max(-0.5, Math.min(0.5, targetRotX + dy * 0.005));
        } else if (pointerInside) {
          // cursor-follow tilt when hovering, not dragging
          var rect = host.getBoundingClientRect();
          var ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          targetRotX = ny * 0.18;
        }
      });
      function endDrag() {
        touchPending = false;
        dragging = false;
        host.classList.remove("is-grabbing");
      }
      el.addEventListener("pointerup", endDrag);
      el.addEventListener("pointercancel", endDrag);
      // Hover is a mouse idea: a touch fires enter/leave around every tap,
      // and pointerInside pauses the idle spin. Touch never sets it, so
      // the mark keeps turning between thumbs.
      el.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "touch") pointerInside = true;
      });
      el.addEventListener("pointerleave", function (e) {
        if (e.pointerType === "touch") return;
        pointerInside = false;
        targetRotX = 0;
      });

      // Phone stand-in for the desktop hover tilt: the mark pitches with
      // its position on screen (looked at from below as it enters, level
      // at mid-screen, from above as it leaves). Position-bound, so the
      // same scroll offset always shows the same tilt.
      if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) {
        var tiltQueued = false;
        var scrollTilt = function () {
          tiltQueued = false;
          var rect = host.getBoundingClientRect();
          var vh = window.innerHeight || 1;
          var n = ((rect.top + rect.height / 2) / vh) * 2 - 1; // -1 top .. 1 bottom
          targetRotX = Math.max(-1, Math.min(1, n)) * 0.18;
        };
        window.addEventListener("scroll", function () {
          if (!tiltQueued) { tiltQueued = true; requestAnimationFrame(scrollTilt); }
        }, { passive: true });
        scrollTilt();
      }

      window.addEventListener("resize", size);
      window.addEventListener("pagehide", function () {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null;
        // The renderer is disposed below; nothing may restart the loop on it.
        onViewChange = null;
        document.removeEventListener("visibilitychange", syncLoop);
        renderer.dispose();
        scene.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach(function (m) {
              for (var k in m) {
                if (m[k] && m[k].isTexture) m[k].dispose();
              }
              m.dispose();
            });
          }
        });
      });
    }
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        inView = entry.isIntersecting;
        if (inView) start();
        if (onViewChange) onViewChange();
      });
    }, { rootMargin: "600px" });
    io.observe(host);
  } else {
    start();
  }
})();
