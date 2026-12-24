/* Interactive 3D mark viewer — the closing brand moment. The journey
 * opens with the sculpture as film (scroll-scrub hero); the page closes
 * with the same sculpture as a real 3D object in the visitor's hands.
 * Per the website motion source material (yt-IR1tzLU-r_4): image ->
 * image-to-3D -> GLB -> cursor-driven interactive model.
 *
 * Classic script; three.js and the GLB arrive by dynamic import() only
 * from window.StradigiMark3D.init() (contract for the page's lazy loader:
 * super-brain proof/B1-CONTRACT.md, 2026-12-21). Nothing three.js is
 * requested before the visitor's first scroll: the page's first paint
 * pays for none of the 720 KB of three or the 3.8 MB model.
 * Fallbacks: the static .mark3d-fallback img stays visible when
 * reduced-motion is set, WebGL is unavailable, or anything fails.
 *
 * One WebGL context at most from this file, and only while the band is
 * within a screen of the viewport: the renderer is created on the way in
 * and dropped with forceContextLoss() on the way out. Browsers cap live
 * contexts (Safari evicts the oldest), so a context parked off-screen for
 * the rest of the visit is what knocked other scenes blank. The model
 * stays in memory and re-uploads to the next renderer.
 *
 * Technique D obligations (superbrain-website-creation-sop): WebGL
 * probe + static fallback, GPU disposal on pagehide, and the whole
 * module is skipped under prefers-reduced-motion. */
(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var host = document.getElementById("mark3d");
  var initPromise = null;

  // The probe's own context is released at once. Left to garbage
  // collection it stayed live and counted against the context cap.
  function webglAvailable() {
    try {
      var c = document.createElement("canvas");
      var gl = c.getContext("webgl2") || c.getContext("webgl");
      if (!gl) return false;
      var lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  }

  window.StradigiMark3D = {
    init: function () {
      if (initPromise) return initPromise;
      if (!host || reduceMotion || !webglAvailable()) {
        initPromise = Promise.resolve(false);
        return initPromise;
      }
      initPromise = Promise.all([
        import("../assets/vendor/three.module.min.js"),
        import("../assets/vendor/GLTFLoader.js"),
      ]).then(function (mods) {
        return initViewer(mods[0], mods[1].GLTFLoader);
      }).catch(function () {
        return false; // fallback image simply stays visible
      });
      return initPromise;
    },
  };
  if (!host || reduceMotion) return;

  // Kept current by the observer below for the page's whole life, not
  // just the first entry: the context and the loop exist only while true.
  var inView = !("IntersectionObserver" in window);
  var onViewChange = null;

  function initViewer(THREE, GLTFLoader) {
    var renderer = null, scene, camera, model, rafId = null;
    var targetRotY = 0, targetRotX = 0;
    var velY = 0;
    var IDLE_SPIN = 0.0035;
    var dragging = false;
    var lastX = 0, lastY = 0;
    var pointerInside = false;
    var disposed = false;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 3.2);

    scene.add(new THREE.AmbientLight(0x8fb6ec, 0.3));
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
      if (!renderer) return;
      var rect = host.getBoundingClientRect();
      var w = Math.max(rect.width, 1);
      var h = Math.max(rect.height, 1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }

    /* The film and this viewer must read as one object (answer key C20).
     * The film (tools/blender/opening.py) dresses this same GLB: the baked
     * atlas is two-tone, deep blue where the glass is and white where the
     * rim is, and its red channel is the mask between coated blue glass
     * and brushed steel; a six-piece steel ring closes round it. Shown raw
     * here, the atlas read as flat purple with a white outline and no ring.
     * Same constants as opening.py so the two cannot drift silently. */
    var RING_IN = 1.08, RING_OUT = 1.26, RING_DEPTH = 0.29, SEAM_DEG = 0.8;
    var LIGHT_RING_R = 1.38, LIGHT_RING_TILT = 25;
    var BLUE_700 = new THREE.Color("#123E7A");
    var STEEL = new THREE.Color().setRGB(0.58, 0.60, 0.64, THREE.LinearSRGBColorSpace);

    function dressAsFilm(root) {
      root.traverse(function (o) {
        if (!o.isMesh || !o.material || !o.material.map || !o.material.map.image) return;
        var src = o.material.map.image;
        var N = 1024; // half the atlas: a mask needs no more, and it is CPU work
        var c = document.createElement("canvas");
        c.width = c.height = N;
        var g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(src, 0, 0, N, N);
        var px = g.getImageData(0, 0, N, N);
        var mr = g.createImageData(N, N);
        var d = px.data, m = mr.data;
        var blue = BLUE_700.clone().convertLinearToSRGB();
        var steel = STEEL.clone().convertLinearToSRGB();
        for (var i = 0; i < d.length; i += 4) {
          var t = (d[i] / 255 - 0.35) / 0.3; // opening.py: map range 0.35..0.65
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          d[i] = 255 * (blue.r + (steel.r - blue.r) * t);
          d[i + 1] = 255 * (blue.g + (steel.g - blue.g) * t);
          d[i + 2] = 255 * (blue.b + (steel.b - blue.b) * t);
          m[i] = 0;
          m[i + 1] = 255 * (0.1 + 0.14 * t); // roughness: glass 0.1, steel 0.24
          m[i + 2] = 255 * t;                // metalness: glass 0, steel 1
          m[i + 3] = 255;
        }
        g.putImageData(px, 0, 0);
        var colorTex = new THREE.CanvasTexture(c);
        colorTex.colorSpace = THREE.SRGBColorSpace;
        colorTex.flipY = o.material.map.flipY;
        var c2 = document.createElement("canvas");
        c2.width = c2.height = N;
        c2.getContext("2d").putImageData(mr, 0, 0);
        var mrTex = new THREE.CanvasTexture(c2);
        mrTex.flipY = o.material.map.flipY;
        var old = o.material;
        o.material = new THREE.MeshPhysicalMaterial({
          map: colorTex,
          metalnessMap: mrTex,
          roughnessMap: mrTex,
          metalness: 1,
          roughness: 1,
          clearcoat: 0.55,
          clearcoatRoughness: 0.08,
          side: old.side,
        });
        old.map.dispose();
        old.dispose();
      });
    }

    function steelRing() {
      var group = new THREE.Group();
      var mat = new THREE.MeshStandardMaterial({ color: STEEL, metalness: 1, roughness: 0.24 });
      var BEVEL = 0.025;
      for (var k = 0; k < 6; k++) {
        var mid = THREE.MathUtils.degToRad(90 - 60 * k);
        var half = THREE.MathUtils.degToRad(30 - SEAM_DEG);
        var shape = new THREE.Shape();
        shape.absarc(0, 0, RING_OUT - BEVEL, mid - half, mid + half, false);
        shape.absarc(0, 0, RING_IN + BEVEL, mid + half, mid - half, true);
        var geo = new THREE.ExtrudeGeometry(shape, {
          depth: RING_DEPTH - 2 * BEVEL,
          bevelEnabled: true,
          bevelThickness: BEVEL,
          bevelSize: BEVEL,
          bevelSegments: 3,
          curveSegments: 24,
        });
        geo.translate(0, 0, -(RING_DEPTH - 2 * BEVEL) / 2);
        group.add(new THREE.Mesh(geo, mat));
      }
      // The film's last beat: one light ring, tilted, at its settled glow.
      // Unlit so it reads as light, not as another steel part.
      var glow = new THREE.Mesh(
        new THREE.TorusGeometry(LIGHT_RING_R, 0.012, 8, 160),
        new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(0.55, 0.72, 1.0, THREE.LinearSRGBColorSpace).multiplyScalar(1.6) })
      );
      glow.rotation.x = THREE.MathUtils.degToRad(LIGHT_RING_TILT);
      group.add(glow);
      return group;
    }

    // Steel is a mirror: with only punctual lights it renders black between
    // highlights. A small studio (a softbox key, a blue rim, a low floor fill
    // as in the film, and a dim wall the front faces mirror) is baked to an environment map per
    // renderer, since the map belongs to the context that made it.
    var studio = new THREE.Scene();
    studio.background = new THREE.Color(0x05080e);
    function softbox(color, strength, w, h, x, y, z) {
      var mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide })
      );
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      studio.add(mesh);
    }
    softbox(0xffffff, 9, 4, 2.5, -3, 4, 4);   // key, upper left front
    softbox(0x1d5fbf, 5, 2, 6, -5, 0.5, -3);  // blue rim, left behind
    softbox(0xdfe6f0, 1.6, 8, 1.2, 0, -3, 3); // low fill, the lit floor
    softbox(0x9fb4d0, 0.9, 6, 3, 0, 1.5, 6);  // studio wall behind the lens: the faces' sheen
    var envTex = null;

    // Renderer creation is the real WebGL test: if it throws (context
    // refused, GPU blocklisted) the fallback image simply stays.
    function mount() {
      if (renderer || disposed) return;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch (e) {
        renderer = null;
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      var pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(studio, 0.04).texture;
      pmrem.dispose();
      scene.environment = envTex;
      size();
      renderer.domElement.className = "mark3d-canvas";
      host.appendChild(renderer.domElement);
      host.classList.add("is-live");
      wireCanvas(renderer.domElement);
    }

    function unmount() {
      if (!renderer) return;
      var el = renderer.domElement;
      scene.environment = null;
      if (envTex) envTex.dispose();
      envTex = null;
      renderer.dispose();
      renderer.forceContextLoss();
      renderer = null;
      dragging = false;
      host.classList.remove("is-live", "is-grabbing");
      if (el.parentNode) el.parentNode.removeChild(el);
    }

    // A full-DPR antialiased scene left spinning off-screen costs GPU and
    // battery for the rest of the visit, so the loop stops outright while
    // the section is out of range or the tab is hidden, and the context
    // itself goes when the band leaves range. The idle spin resumes from
    // where it froze.
    function running() { return inView && !document.hidden; }
    function syncLoop() {
      if (disposed) return;
      if (inView) mount();
      else unmount();
      if (running() && renderer) {
        if (rafId === null) rafId = requestAnimationFrame(tick);
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    var ready = new Promise(function (resolve) {
      new GLTFLoader().load(
        host.getAttribute("data-glb"),
        function (gltf) {
          model = new THREE.Group();
          model.add(gltf.scene);
          dressAsFilm(gltf.scene);
          model.add(steelRing());
          // Centre and fit the whole object, rings included, inside the 4:5
          // stage's 0.88 half-width: at the old 1.25 the bare S overran it
          // and was cut at both edges as it turned.
          var box = new THREE.Box3().setFromObject(model);
          var center = box.getCenter(new THREE.Vector3());
          var sphere = box.getBoundingSphere(new THREE.Sphere());
          var fit = 0.86 / sphere.radius;
          model.scale.setScalar(fit);
          model.position.copy(center).multiplyScalar(-fit);
          var pivot = new THREE.Group();
          pivot.add(model);
          scene.add(pivot);
          model = pivot;

          wireWindow();
          onViewChange = syncLoop;
          document.addEventListener("visibilitychange", syncLoop);
          syncLoop();
          resolve(true);
        },
        undefined,
        function () { resolve(false); /* fallback image stays */ }
      );
    });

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

    // Per canvas: each mount() makes a fresh canvas, so its listeners
    // are attached again and go away with it.
    function wireCanvas(el) {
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
    }

    // Once per page.
    function wireWindow() {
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
        unmount();
        disposed = true;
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

    return ready;
  }

  // Self-arming, so the mark never depends on another file calling init:
  // within one screen of the viewport AND after the first user scroll. The
  // scroll gate is what keeps three.js out of the first paint even when a
  // short viewport or a deep link lands near the band.
  var scrolled = false;
  function arm() {
    if (scrolled && inView) window.StradigiMark3D.init();
  }
  function firstScroll(e) {
    // Inner scrollers (the phone testimonial row snapping at load) fire
    // scroll events that capture on window too; only the page's own
    // scroll is the visitor's first scroll. Same rule as motion-bands.js.
    if (e && e.type === "scroll" && e.target !== document) return;
    if (scrolled) return;
    scrolled = true;
    ["scroll", "wheel", "touchstart", "keydown"].forEach(function (t) {
      window.removeEventListener(t, firstScroll, true);
    });
    arm();
  }
  ["scroll", "wheel", "touchstart", "keydown"].forEach(function (t) {
    window.addEventListener(t, firstScroll, { capture: true, passive: true });
  });

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        inView = entry.isIntersecting;
        arm();
        if (onViewChange) onViewChange();
      });
    }, { rootMargin: "100% 0px" });
    io.observe(host);
  }
})();
