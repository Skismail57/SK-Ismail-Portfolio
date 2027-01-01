/**
 * three-scenes.js — Phase 11 WebGL 3D layer for the portfolio.
 *
 * One ES module entry point for every WebGL effect. It feature-detects WebGL
 * and honours `prefers-reduced-motion`, then lazily builds a single renderer per
 * section the first time that section scrolls into view. A shared rAF loop only
 * touches sections that are actually on screen, so an off-screen section costs
 * nothing.
 *
 * If WebGL is unavailable, the context is lost, or the visitor asked for reduced
 * motion, the module does nothing at all and the existing SVG/CSS fallbacks stay
 * exactly as they are today.
 *
 * Three.js is vendored locally at ./vendor/ (r186.1) — no CDN, no CSP change.
 */
import * as THREE from './vendor/three.module.js';

(function () {
  'use strict';

  // ---- Capability gating ---------------------------------------------------
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return; // motion is off: leave the static design untouched

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext &&
        (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) { return false; }
  }
  if (!hasWebGL()) return;

  var finePointer = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var isMobile = window.matchMedia && window.matchMedia('(max-width: 767px)').matches;
  var MAX_DPR = isMobile ? 1.5 : 2; // cap the backbuffer so mobile GPUs keep up

  // Neon palette shared with style.css / the SVG lock.
  var C = {
    purple: 0xa855ff,
    cyan: 0x31dcff,
    deep: 0x080a25,
    pink: 0xf1dfff
  };

  // ---- Scene registry + shared animation loop ------------------------------
  var scenes = [];
  var running = false;
  var last = 0;

  function start() {
    if (running) return;
    running = true;
    last = 0;
    requestAnimationFrame(loop);
  }

  function loop(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    var elapsed = now / 1000;
    var anyVisible = false;

    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (s.dead || !s.visible) continue;
      anyVisible = true;
      try {
        if (s.update) s.update(dt, elapsed);
        s.renderer.render(s.scene, s.camera);
      } catch (e) { /* never let one scene break the loop */ }
    }

    if (anyVisible) requestAnimationFrame(loop);
    else running = false; // everything off-screen: sleep until re-entered
  }

  /**
   * Mount a WebGL scene on a canvas.
   *
   * @param {HTMLCanvasElement} canvas
   * @param {object} opts
   * @param {function} opts.build  ({THREE, scene, camera, renderer}) => {update, resize?}
   * @param {function} [opts.onReady]  called once the first frame is drawn
   */
  function mount(canvas, opts) {
    if (!canvas) return null;

    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas: canvas,
        antialias: !isMobile,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch (e) { return null; }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
    renderer.setClearAlpha(0);
    renderer.setSize(1, 1, false);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);

    var api = opts.build({ THREE: THREE, scene: scene, camera: camera, renderer: renderer }) || {};

    var entry = {
      canvas: canvas, renderer: renderer, scene: scene, camera: camera,
      update: api.update, visible: false, dead: false
    };

    function resize() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width));
      var h = Math.max(1, Math.round(r.height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_DPR));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (api.resize) api.resize(w, h);
    }

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe(canvas);
    } else {
      window.addEventListener('resize', resize);
    }
    resize();

    // Exposed so a scene can re-measure once its layout has settled (e.g. the
    // contact card's entrance animation, which scales the whole card).
    entry.resize = resize;

    canvas.addEventListener('webglcontextlost', function (e) {
      e.preventDefault();
      entry.dead = true;
      canvas.style.display = 'none';
      if (opts.onLost) opts.onLost();
    }, false);

    var io = new IntersectionObserver(function (entries) {
      var vis = false;
      for (var j = 0; j < entries.length; j++) vis = vis || entries[j].isIntersecting;
      entry.visible = vis;
      if (vis) start();
    }, { threshold: 0.02 });
    io.observe(canvas);

    scenes.push(entry);
    if (opts.onReady) opts.onReady(entry);
    return entry;
  }

  // ---- About: 3D cryptographic lock ---------------------------------------
  function roundedRectShape(w, h, r) {
    var s = new THREE.Shape();
    var x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  function buildLock() {
    var host = document.getElementById('encryptionLock');
    var canvas = document.getElementById('lockCanvas');
    if (!host || !canvas) return;

    // Use the SVG lock (matches the reference decryption-lock graphic).
    // WebGL 3D lock is intentionally disabled so the SVG shows.
    // host.classList.add('lock-3d-on');

    var unlock = { active: false, t: 0, boosted: false, done: false };
    var shackleGroup = null;
    var bodyGroup = null;
    var coreMat = null;
    var allMats = [];
    var sh = { y: 0, vy: 0 };
    var G = -13; // gravity for the shackle spring (world units / s^2)

    mount(canvas, {
      onLost: function () { host.classList.remove('lock-3d-on'); },

      build: function (ctx) {
        var scene = ctx.scene, camera = ctx.camera;

        camera.position.set(0, 0.25, 4.4);
        camera.lookAt(0, 0.15, 0);

        scene.add(new THREE.AmbientLight(0x554488, 1.1));

        var key = new THREE.PointLight(C.purple, 40, 18, 2.2);
        key.position.set(-2.2, 2.2, 3);
        scene.add(key);

        var rim = new THREE.PointLight(C.cyan, 34, 18, 2.2);
        rim.position.set(2.6, -1.2, 2.4);
        scene.add(rim);

        var fill = new THREE.DirectionalLight(0xffffff, 0.7);
        fill.position.set(1.5, 3, 4);
        scene.add(fill);

        var root = new THREE.Group();
        scene.add(root);

        // --- Body: beveled rounded slab ---
        bodyGroup = new THREE.Group();
        root.add(bodyGroup);

        var bodyMat = new THREE.MeshStandardMaterial({
          color: C.deep, metalness: 0.85, roughness: 0.32,
          emissive: new THREE.Color(C.purple), emissiveIntensity: 0.12
        });
        allMats.push(bodyMat);
        var bodyGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.5, 1.55, 0.24), {
          depth: 0.5, bevelEnabled: true, bevelThickness: 0.09,
          bevelSize: 0.09, bevelSegments: 4, curveSegments: 10
        });
        bodyGeo.center();
        var body = new THREE.Mesh(bodyGeo, bodyMat);
        bodyGroup.add(body);

        // --- Trim frame (thin emissive outline plate) ---
        var trimMat = new THREE.MeshStandardMaterial({
          color: 0x2a1560, metalness: 0.9, roughness: 0.25,
          emissive: new THREE.Color(C.cyan), emissiveIntensity: 0.5
        });
        allMats.push(trimMat);
        var trimGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.72, 1.77, 0.3), {
          depth: 0.14, bevelEnabled: true, bevelThickness: 0.03,
          bevelSize: 0.03, bevelSegments: 2, curveSegments: 10
        });
        trimGeo.center();
        var trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.z = -0.06;
        bodyGroup.add(trim);

        // --- Core ring + keyhole on the front face ---
        coreMat = new THREE.MeshStandardMaterial({
          color: 0x0b0a2a, emissive: new THREE.Color(C.pink),
          emissiveIntensity: 0.9, metalness: 0.3, roughness: 0.4
        });
        allMats.push(coreMat);

        var ringGeo = new THREE.TorusGeometry(0.34, 0.055, 14, 40);
        var ring = new THREE.Mesh(ringGeo, coreMat);
        ring.position.z = 0.36;
        bodyGroup.add(ring);

        var dashGeo = new THREE.TorusGeometry(0.44, 0.016, 8, 48);
        var dashMat = new THREE.MeshStandardMaterial({
          color: 0x0b0a2a, emissive: new THREE.Color(C.cyan), emissiveIntensity: 1.1
        });
        allMats.push(dashMat);
        var dash = new THREE.Mesh(dashGeo, dashMat);
        dash.position.z = 0.36;
        bodyGroup.add(dash);

        var keyhole = new THREE.Group();
        var khHead = new THREE.Mesh(
          new THREE.CylinderGeometry(0.09, 0.09, 0.06, 18),
          new THREE.MeshStandardMaterial({
            color: 0xf6ecff, emissive: new THREE.Color(C.pink), emissiveIntensity: 0.7,
            metalness: 0.2, roughness: 0.5
          })
        );
        khHead.rotation.x = Math.PI / 2;
        var khSlot = new THREE.Mesh(
          new THREE.BoxGeometry(0.085, 0.24, 0.05),
          khHead.material
        );
        khSlot.position.y = -0.14;
        allMats.push(khHead.material);
        keyhole.add(khHead, khSlot);
        keyhole.position.z = 0.37;
        bodyGroup.add(keyhole);

        // --- Shackle: half torus hinged on the left, physics-driven ---
        shackleGroup = new THREE.Group();
        shackleGroup.position.set(0, 0.78, 0);
        root.add(shackleGroup);

        var shackleMat = new THREE.MeshStandardMaterial({
          color: 0xd9c8ff, metalness: 0.95, roughness: 0.18,
          emissive: new THREE.Color(C.purple), emissiveIntensity: 0.45
        });
        allMats.push(shackleMat);
        var shackleGeo = new THREE.TorusGeometry(0.5, 0.085, 18, 56, Math.PI);
        var shackle = new THREE.Mesh(shackleGeo, shackleMat);
        shackleGroup.add(shackle);

        // hinge block on the left so the shackle reads as a real hinge
        var hinge = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.5, 14),
          shackleMat
        );
        hinge.position.set(-0.5, 0, 0);
        hinge.rotation.z = Math.PI / 2;
        hinge.rotation.y = Math.PI / 2;
        shackleGroup.add(hinge);

        root.rotation.x = -0.08;

        var baseRootY = 0;

        function update(dt, elapsed) {
          // idle: gentle sway + rim glow pulse
          var pulse = 0.9 + Math.sin(elapsed * 1.9) * 0.35;
          coreMat.emissiveIntensity = pulse;
          dash.scale.setScalar(1 + Math.sin(elapsed * 1.9) * 0.04);

          if (!unlock.active) {
            root.rotation.y = Math.sin(elapsed * 0.5) * 0.45;
            root.position.y = baseRootY + Math.sin(elapsed * 0.8) * 0.015;
            return;
          }

          // --- unlock physics ---
          unlock.t += dt;

          sh.vy += G * dt;
          sh.y += sh.vy * dt;
          if (sh.y <= 0 && sh.vy < 0) {
            sh.y = 0;
            sh.vy = -sh.vy * 0.42;      // restitution
            if (Math.abs(sh.vy) < 0.55) sh.vy = 0;
          }
          if (unlock.t > 0.8 && !unlock.boosted) {
            unlock.boosted = true;
            sh.vy = 6.4;                // final launch impulse
          }

          shackleGroup.position.y = 0.78 + sh.y;
          shackleGroup.rotation.z = -0.38 * Math.min(1, unlock.t / 0.55)
            - 0.9 * Math.max(0, unlock.t - 0.8);
          shackleGroup.rotation.x = 0.2 * Math.max(0, unlock.t - 0.8);

          // body recoil + spin once the shackle is thrown clear
          var spin = Math.max(0, unlock.t - 0.85);
          root.rotation.y = Math.sin(Math.min(unlock.t, 0.5) * 2) * 0.08 + spin * 1.1;
          bodyGroup.rotation.z = -0.12 * Math.min(1, unlock.t / 0.6);

          // flash then fade everything out
          var flash = Math.max(0, 1 - Math.abs(unlock.t - 0.9) / 0.35);
          for (var i = 0; i < allMats.length; i++) {
            var m = allMats[i];
            m.transparent = true;
            m.opacity = Math.max(0, 1 - Math.max(0, unlock.t - 0.95) * 1.8);
            m.emissiveIntensity = (m.userData.base || m.emissiveIntensity) + flash * 0.9;
          }
          root.scale.setScalar(1 - 0.22 * Math.max(0, unlock.t - 0.9));
        }

        return { update: update };
      }
    });

    // The unlock is driven by script.js, which calls this and then reveals the
    // About content after the returned duration.
    window.__lock3DUnlock = function () {
      if (unlock.active) return 0;
      unlock.active = true;
      start();
      return 1500;
    };
  }

  // ---- Contact: holographic globe, orbiting satellites, data streams ------
  //
  // Everything is built inside `.contact-left`, behind the text, so the card
  // keeps its existing colours and layout. The camera is set up so one world
  // unit equals one CSS pixel at z = 0, which lets the globe be anchored to the
  // real position of the profile circle at any breakpoint.
  var BLR = { lat: 12.9716, lon: 77.5946 }; // Bengaluru

  function buildContact() {
    var host = document.querySelector('#contact .contact-left');
    var canvas = document.getElementById('contactCanvas');
    if (!host || !canvas) return;

    var circleEl = host.querySelector('.profile-circle');

    // Ring inclinations / radii. TILT[k] is the same angle the ring mesh is
    // rotated by about X, so the orbit maths below matches the drawn ring.
    var RING_R = [1.12, 1.24, 1.36];
    var TILT = [0, 0.42, -0.6];
    var RING_COLOR = [C.cyan, C.purple, C.pink];
    var SAT_COLOR = [0x0a66c2, 0x9aa6b8, 0x31dcff, 0x25d366]; // in / gh / mail / wa
    var TRAIL = 12;

    var STREAMS = isMobile ? 70 : 150;
    var CHANNELS = isMobile ? 6 : 9;
    var RAILS = CHANNELS;

    var viewW = 1, viewH = 1;
    var radius = 120;
    var haloBase = 360;
    var aimX = 0, aimY = 0, curX = 0, curY = 0;

    var root = null, sphereGroup = null, orbitGroup = null, halo = null;
    var markerRing = null, markerRingMat = null;
    var sats = [];
    var streamGeo = null, streamPos = null, streamData = null;
    var railGeo = null, railPos = null;
    var tmpV = new THREE.Vector3();

    // Unit-sphere position of a point on an inclined orbit. With TILT = 0 the
    // ring lies flat in the XZ plane, exactly like the mesh built below.
    function orbitPos(angle, ring, out) {
      var r = RING_R[ring], tx = TILT[ring];
      out.set(
        Math.cos(angle) * r,
        -Math.sin(angle) * r * Math.sin(tx),
        Math.sin(angle) * r * Math.cos(tx)
      );
      return out;
    }

    function spherePoint(latDeg, lonDeg, scale) {
      var lat = latDeg * Math.PI / 180;
      var lon = lonDeg * Math.PI / 180;
      var cl = Math.cos(lat);
      return new THREE.Vector3(
        cl * Math.sin(lon) * scale,
        Math.sin(lat) * scale,
        cl * Math.cos(lon) * scale
      );
    }

    // A soft radial glow so the globe reads as a projection rather than a ball.
    function makeHaloTexture() {
      var c = document.createElement('canvas');
      c.width = c.height = 256;
      var g = c.getContext('2d');
      var grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      grd.addColorStop(0, 'rgba(168, 85, 255, 0.40)');
      grd.addColorStop(0.42, 'rgba(49, 220, 255, 0.20)');
      grd.addColorStop(1, 'rgba(49, 220, 255, 0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, 256, 256);
      return new THREE.CanvasTexture(c);
    }

    function buildDataStreams(scene) {
      streamData = [];
      streamPos = new Float32Array(STREAMS * 3);
      var colors = new Float32Array(STREAMS * 3);

      var cyan = new THREE.Color(C.cyan);
      var purple = new THREE.Color(C.purple);
      var pink = new THREE.Color(C.pink);

      for (var i = 0; i < STREAMS; i++) {
        // Packets are grouped into evenly spaced channels so the cloud reads as
        // a set of vertical streams rather than random noise.
        var ch = i % CHANNELS;
        streamData.push({
          u: (ch + 0.5) / CHANNELS + (Math.random() - 0.5) * 0.02,
          v: Math.random() * 1.12 - 0.06,
          z: -170 + Math.random() * 150,
          sp: 0.05 + Math.random() * 0.15
        });

        var col = i % 5 === 0 ? pink : (i % 3 === 0 ? purple : cyan);
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }

      streamGeo = new THREE.BufferGeometry();
      streamGeo.setAttribute('position', new THREE.BufferAttribute(streamPos, 3));
      streamGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

      scene.add(new THREE.Points(streamGeo, new THREE.PointsMaterial({
        size: 2.6, vertexColors: true, transparent: true, opacity: 0.55,
        depthWrite: false, sizeAttenuation: true
      })));

      // Faint rails behind the packets give the streams a visible channel.
      railPos = new Float32Array(RAILS * 6);
      for (var k = 0; k < RAILS; k++) {
        railPos[k * 6 + 2] = -60;
        railPos[k * 6 + 5] = -60;
      }
      railGeo = new THREE.BufferGeometry();
      railGeo.setAttribute('position', new THREE.BufferAttribute(railPos, 3));
      scene.add(new THREE.LineSegments(railGeo, new THREE.LineBasicMaterial({
        color: C.cyan, transparent: true, opacity: 0.13, depthWrite: false
      })));
    }

    function buildGlobe(scene) {
      root = new THREE.Group();
      scene.add(root);

      halo = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          map: makeHaloTexture(), transparent: true,
          depthWrite: false, depthTest: false
        })
      );
      root.add(halo);

      // --- the globe itself: a translucent body + a bright graticule ---
      sphereGroup = new THREE.Group();
      root.add(sphereGroup);

      sphereGroup.add(new THREE.Mesh(
        new THREE.SphereGeometry(1, 28, 20),
        new THREE.MeshBasicMaterial({
          color: 0x0a1230, transparent: true, opacity: 0.42, depthWrite: false
        })
      ));

      sphereGroup.add(new THREE.Mesh(
        new THREE.SphereGeometry(1.002, 28, 20),
        new THREE.MeshBasicMaterial({
          color: C.cyan, wireframe: true, transparent: true,
          opacity: 0.2, depthWrite: false
        })
      ));

      var equator = new THREE.Mesh(
        new THREE.TorusGeometry(1.003, 0.007, 6, 96),
        new THREE.MeshBasicMaterial({
          color: C.cyan, transparent: true, opacity: 0.55, depthWrite: false
        })
      );
      equator.rotation.x = Math.PI / 2; // bright equator band
      sphereGroup.add(equator);

      // --- Bengaluru marker: pin + dot + pulsing ring + beam ---
      var m = spherePoint(BLR.lat, BLR.lon, 1);
      var up = new THREE.Vector3(0, 1, 0);
      var fwd = new THREE.Vector3(0, 0, 1);

      var pin = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.12, 12),
        new THREE.MeshBasicMaterial({ color: C.pink, transparent: true, opacity: 0.95 })
      );
      pin.position.copy(m).multiplyScalar(1.08);
      pin.quaternion.setFromUnitVectors(up, m);
      sphereGroup.add(pin);

      var dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.032, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff0ff, transparent: true, opacity: 1 })
      );
      dot.position.copy(m).multiplyScalar(1.02);
      sphereGroup.add(dot);

      markerRingMat = new THREE.MeshBasicMaterial({
        color: C.pink, transparent: true, opacity: 0.85,
        side: THREE.DoubleSide, depthWrite: false
      });
      markerRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.085, 28), markerRingMat);
      markerRing.position.copy(m).multiplyScalar(1.03);
      markerRing.quaternion.setFromUnitVectors(fwd, m);
      sphereGroup.add(markerRing);

      var beamGeo = new THREE.BufferGeometry().setFromPoints([
        m.clone().multiplyScalar(1.0), m.clone().multiplyScalar(1.42)
      ]);
      sphereGroup.add(new THREE.Line(beamGeo, new THREE.LineBasicMaterial({
        color: C.pink, transparent: true, opacity: 0.6, depthWrite: false
      })));

      // --- orbits + satellites ---
      orbitGroup = new THREE.Group();
      root.add(orbitGroup);

      for (var k = 0; k < RING_R.length; k++) {
        var ring = new THREE.Mesh(
          new THREE.RingGeometry(RING_R[k] - 0.004, RING_R[k] + 0.004, 96),
          new THREE.MeshBasicMaterial({
            color: RING_COLOR[k], transparent: true, opacity: 0.22,
            side: THREE.DoubleSide, depthWrite: false
          })
        );
        ring.rotation.x = Math.PI / 2 + TILT[k];
        orbitGroup.add(ring);
      }

      for (var i = 0; i < SAT_COLOR.length; i++) {
        var node = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.055, 0),
          new THREE.MeshBasicMaterial({ color: SAT_COLOR[i], transparent: true, opacity: 0.95 })
        );
        orbitGroup.add(node);

        var tpos = new Float32Array(TRAIL * 3);
        var tgeo = new THREE.BufferGeometry();
        tgeo.setAttribute('position', new THREE.BufferAttribute(tpos, 3));
        var trail = new THREE.Line(tgeo, new THREE.LineBasicMaterial({
          color: SAT_COLOR[i], transparent: true, opacity: 0.45, depthWrite: false
        }));
        orbitGroup.add(trail);

        sats.push({
          node: node, trail: trail, tpos: tpos,
          ring: i % RING_R.length,
          phase: (i / SAT_COLOR.length) * Math.PI * 2,
          spd: 0.42 + i * 0.07,
          gap: 0.05
        });
      }
    }

    function measureAnchor() {
      var nr = canvas.getBoundingClientRect();
      var w = nr.width, h = nr.height;
      if (!w || !h) return;

      if (circleEl) {
        var cr = circleEl.getBoundingClientRect();
        var cy = h / 2 - (cr.top - nr.top + cr.height / 2);

        // Keep the bottom of the globe above the first line of body copy so the
        // hologram never sits behind the text.
        var floor = -h / 2;
        var copy = host.querySelector('.contact-info > p');
        if (copy) {
          var cpr = copy.getBoundingClientRect();
          floor = h / 2 - (cpr.top - nr.top);
        }

        radius = Math.min(cr.width * 0.8, w * 0.34, Math.max(36, cy - floor));

        root.position.x = (cr.left - nr.left + cr.width / 2) - w / 2;
        root.position.y = cy;
      } else {
        radius = Math.min(w * 0.34, h * 0.2);
        root.position.set(0, h * 0.26, 0);
      }

      var r = Math.max(10, radius);
      sphereGroup.scale.setScalar(r);
      orbitGroup.scale.setScalar(r);
      haloBase = r * 2.5;
      halo.scale.set(haloBase, haloBase, 1);
      halo.position.z = -r * 0.3;
    }

    mount(canvas, {
      onLost: function () { host.classList.remove('contact-3d-on'); },

      build: function (ctx) {
        var scene = ctx.scene, camera = ctx.camera;

        buildDataStreams(scene);
        buildGlobe(scene);

        // The visitor can nudge the globe by moving the pointer over the column;
        // drag is deliberately avoided so text selection keeps working.
        if (finePointer) {
          host.addEventListener('pointermove', function (e) {
            var r = host.getBoundingClientRect();
            if (!r.width || !r.height) return;
            aimX = ((e.clientX - r.left) / r.width - 0.5) * 2;
            aimY = ((e.clientY - r.top) / r.height - 0.5) * 2;
            if (aimX > 1) aimX = 1; else if (aimX < -1) aimX = -1;
            if (aimY > 1) aimY = 1; else if (aimY < -1) aimY = -1;
          }, { passive: true });

          host.addEventListener('pointerleave', function () {
            aimX = 0;
            aimY = 0;
          }, { passive: true });
        }

        return {
          resize: function (w, h) {
            viewW = w;
            viewH = h;

            // 1 world unit === 1 CSS pixel at z = 0.
            var dist = (h / 2) / Math.tan((camera.fov * Math.PI / 180) / 2);
            camera.position.set(0, 0, dist);
            camera.near = Math.max(1, dist * 0.2);
            camera.far = dist * 3;
            camera.updateProjectionMatrix();

            measureAnchor();

            for (var i = 0; i < RAILS; i++) {
              var u = (i + 0.5) / RAILS;
              var x = (u - 0.5) * w;
              railPos[i * 6] = x;
              railPos[i * 6 + 1] = -h / 2;
              railPos[i * 6 + 3] = x;
              railPos[i * 6 + 4] = h / 2;
            }
            railGeo.attributes.position.needsUpdate = true;
          },

          update: function (dt, elapsed) {
            var i;

            // --- falling data packets ---
            for (i = 0; i < STREAMS; i++) {
              var s = streamData[i];
              s.v += s.sp * dt;
              if (s.v > 1.08) s.v -= 1.16;
              streamPos[i * 3] = (s.u - 0.5) * viewW;
              streamPos[i * 3 + 1] = (0.5 - s.v) * viewH;
              streamPos[i * 3 + 2] = s.z;
            }
            streamGeo.attributes.position.needsUpdate = true;

            // --- pointer easing ---
            var k = Math.min(1, dt * 4);
            curX += (aimX - curX) * k;
            curY += (aimY - curY) * k;
            root.rotation.y = curX * 0.5;
            root.rotation.x = curY * 0.28;

            // --- globe: rock gently around Bengaluru so the marker stays
            //     on the near side instead of spinning out of view ---
            sphereGroup.rotation.y = -(BLR.lon * Math.PI / 180) +
              Math.sin(elapsed * 0.25) * 0.5;

            // --- marker pulse ---
            var p = (elapsed % 1.8) / 1.8;
            markerRing.scale.setScalar(1 + p * 1.6);
            markerRingMat.opacity = 0.85 * (1 - p);

            // --- satellites ---
            for (i = 0; i < sats.length; i++) {
              var st = sats[i];
              var a = st.phase + elapsed * st.spd;
              orbitPos(a, st.ring, tmpV);
              st.node.position.copy(tmpV);
              st.node.rotation.y += dt * 1.4;
              st.node.rotation.x += dt * 0.9;

              for (var j = 0; j < TRAIL; j++) {
                orbitPos(a - j * st.gap, st.ring, tmpV);
                st.tpos[j * 3] = tmpV.x;
                st.tpos[j * 3 + 1] = tmpV.y;
                st.tpos[j * 3 + 2] = tmpV.z;
              }
              st.trail.geometry.attributes.position.needsUpdate = true;
            }

            halo.scale.set(
              haloBase * (1 + Math.sin(elapsed * 1.1) * 0.035),
              haloBase * (1 + Math.sin(elapsed * 1.1) * 0.035),
              1
            );
          }
        };
      },

      onReady: function (entry) {
        // Only now is there a live context behind the canvas, so reveal the
        // hologram (CSS keys every Phase 11 contact rule on this class).
        host.classList.add('contact-3d-on');

        // The card runs a `scaleIn` entrance; re-measure once it has finished
        // so the globe anchor and the drawing buffer match the final layout.
        window.setTimeout(function () { entry.resize(); }, 500);
        window.setTimeout(function () { entry.resize(); }, 1600);
      }
    });
  }

  // ---- Boot ---------------------------------------------------------------
  function boot() { buildLock(); buildContact(); }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
