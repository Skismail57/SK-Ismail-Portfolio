/**
 * Galaxy star-field — canvas port of the SpacePortfolio reference
 * (components/main/StarBackground.tsx).
 *
 * The reference uses react-three-fiber with:
 *   - 1666 points inside a sphere of radius 1.2   (inSphere(4998 / 3, 1.2))
 *   - camera at z = 1, fov 75
 *   - group rotation z = PI / 4 (static roll)
 *   - PointMaterial: white, size 0.002, sizeAttenuation, depthWrite = false
 *   - the point group turns every frame: pitch += delta / 10 about X,
 *     yaw -= delta / 15 about Y
 *
 * This vanilla port reproduces the same look with no dependencies and a fixed,
 * full-viewport canvas. Respects prefers-reduced-motion and pauses while the
 * tab is hidden.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('galaxy-stars');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0;
  var H = 0;

  // Reference proportions, ported verbatim:
  //   Float32Array(4998) / stride 3  ->  1666 star points inside a sphere r = 1.2
  //   PointMaterial size 0.002, sizeAttenuation, white
  var STAR_COUNT = 1666;
  var RADIUS = 1.2;
  var GROUP_Z = Math.PI / 4;
  var FOV = 75 * Math.PI / 180;
  var POINT_SIZE = 0.002;

  // three.js clamps gl_PointSize to a 1 px minimum, so every on-screen star
  // paints as a tiny but present speck instead of shrinking away to nothing.
  // canvas arc() takes a radius, so the floor is half a pixel. This is what
  // makes the far side of the sphere read as crisp 1 px dust rather than a
  // faint sub-pixel smudge; without it the field thins out toward the edges.
  var DESKTOP_MIN_RADIUS = 0.5;

  // Phone tier — kept for small-screen frame rate. A phone packs the same field
  // into a fraction of the pixels, where the full pool reads denser and larger
  // than it does on a desktop, so small screens draw only the first
  // MOBILE_STAR_COUNT stars at MOBILE_POINT_SCALE of the speck size. The pool is
  // sampled at random, so any prefix is itself a uniform subset — the pattern is
  // identical, just sparser and finer. Desktop (W >= 1024) keeps the full pool.
  var MOBILE_STAR_COUNT = 1386;
  var MOBILE_POINT_SCALE = 0.4;
  var MOBILE_MIN_RADIUS = 0.2; // keep phone specks from vanishing entirely
  var mobileView = false;      // set in resize(); small screens use fewer, smaller stars
  var starCount = STAR_COUNT;  // active draw count; reduced on small screens in resize()

  // --- Motion -------------------------------------------------------------
  // The point field tumbles on two axes every frame:
  //   pitch about X: 0.10 rad/s  (~63 s per revolution)
  //   yaw   about Y: 0.067 rad/s (~94 s per revolution)
  // driven by real elapsed time, so the tumble is frame-rate independent.
  // The pitch runs *positive* about X; running it negative mirrors the swirl
  // the wrong way (the drift then turns clockwise instead of anti-clockwise).
  var SPIN_X = 1 / 10;   // radians / second about the X (pitch) axis
  var SPIN_Y = 1 / 15;   // radians / second about the Y (yaw) axis

  var rotX = 0; // current pitch angle, driven by SPIN_X
  var rotY = 0; // current yaw angle, driven by SPIN_Y
  var rafId = 0;      // pending requestAnimationFrame id, 0 when stopped
  var lastTs = 0;     // timestamp of the last painted frame, 0 while paused
  var reducedMotion = false;
  try {
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {}

  // Star positions (x, y, z), uniformly distributed inside the sphere: random
  // points in the unit cube, rejected while they fall outside the unit sphere
  // (so the volume is uniform), then scaled to radius 1.2. Fixed after build.
  var stars = new Float32Array(STAR_COUNT * 3);
  (function buildStars() {
    for (var i = 0; i < STAR_COUNT; i++) {
      var x, y, z, d2;
      do {
        x = Math.random() * 2 - 1;
        y = Math.random() * 2 - 1;
        z = Math.random() * 2 - 1;
        d2 = x * x + y * y + z * z;
      } while (d2 > 1);
      stars[i * 3] = x * RADIUS;
      stars[i * 3 + 1] = y * RADIUS;
      stars[i * 3 + 2] = z * RADIUS;
    }
  })();

  // Face mask — stars are hidden only inside a small box over the portrait's
  // face; the outfit / laptop / bottle zones stay unmasked. On desktop the hero
  // portrait is pinned to the bottom-right with --u = min(100vh / 941,
  // 100vw / 1672), so the box is derived from that same geometry and lands on
  // the face at any desktop size. Phones lay the portrait out in-flow and
  // opaque, so no mask is needed there.
  var faceLeft = 0, faceRight = 0, faceTop = 0, faceBottom = 0;
  var useFaceMask = false;

  // 3D → screen projection. Camera sits at (0, 0, 1) looking down -Z; three.js
  // takes a vertical fov, so f = (height / 2) / tan(fov / 2). On a portrait
  // screen the horizontal focal is squeezed to the viewport *width*, which pulls
  // the sphere back to its desktop framing instead of throwing most of it off
  // the sides. On a landscape screen (W >= H) the factor is exactly 1, leaving
  // the field byte-for-byte identical to the reference.
  function focalLengths() {
    var fHeight = (H / 2) / Math.tan(FOV / 2);
    return { x: fHeight * Math.min(1, W / H), y: fHeight };
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Small screens draw a thinned-out subset of the pool (see MOBILE_STAR_COUNT)
    // at a smaller speck size (see MOBILE_POINT_SCALE). W >= 1024 keeps the full
    // reference pool, so the desktop field is unchanged.
    mobileView = W <= 1023;
    starCount = mobileView ? MOBILE_STAR_COUNT : STAR_COUNT;

    // Desktop hero-portrait geometry (style.css @media min-width: 1024px):
    //   --u      = min(100vh / 941, 100vw / 1672)
    //   height   = u * 842,  aspect-ratio 1528 / 1252
    //   right    = u * 9.9,  bottom = u * 40
    // The face box below is measured from images/hero-desktop.* (the face sits
    // at ~34–53 % across and ~15–39 % down that crop).
    useFaceMask = W >= 1024;
    if (useFaceMask) {
      var u = Math.min(H / 941, W / 1672);
      var imgH = u * 842;
      var imgW = imgH * (1528 / 1252);
      var imgLeft = W - u * 9.9 - imgW;
      var imgTop = H - u * 40 - imgH;
      faceLeft = imgLeft + imgW * 0.34;
      faceRight = imgLeft + imgW * 0.53;
      faceTop = imgTop + imgH * 0.15;
      faceBottom = imgTop + imgH * 0.39;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    var f = focalLengths();
    var cx = W / 2;
    var cy = H / 2;

    var cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    var cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    var cosZ = Math.cos(GROUP_Z), sinZ = Math.sin(GROUP_Z);

    // Every speck is added to one path and painted with a single fill(). Issuing
    // a beginPath/arc/fill per star meant ~1386 separate draw calls every frame,
    // which alone saturated a phone's compositor. One fill of the same disjoint
    // circles rasterises identically.
    ctx.beginPath();

    for (var i = 0; i < starCount; i++) {
      var x0 = stars[i * 3];
      var y0 = stars[i * 3 + 1];
      var z0 = stars[i * 3 + 2];

      // Reference order (three.js Euler 'XYZ'): pitch about X, then yaw about Y
      // (the two animated spins), then the static PI / 4 roll about Z.
      var y1 = y0 * cosX - z0 * sinX;   // pitch about X
      var z1 = y0 * sinX + z0 * cosX;

      var x2 = x0 * cosY + z1 * sinY;   // yaw about Y
      var z2 = -x0 * sinY + z1 * cosY;

      var x3 = x2 * cosZ - y1 * sinZ;   // static roll about Z
      var y3 = x2 * sinZ + y1 * cosZ;

      // Distance from the camera (at z = 1, looking down -Z).
      var depth = 1 - z2;
      if (depth <= 0.2) continue;

      var sx = cx + x3 * (f.x / depth);
      var sy = cy + y3 * (f.y / depth);

      if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue;

      // Hide the specks that would land on the portrait's face.
      if (useFaceMask &&
          sx >= faceLeft && sx <= faceRight &&
          sy >= faceTop && sy <= faceBottom) continue;

      // Size attenuation — mirrors three.js PointsMaterial exactly:
      //   gl_PointSize = size * (height / 2) / depth  (a point *diameter*).
      // canvas arc() takes a radius, so half it: ~1 px "fine dust" mid-field.
      // three.js clamps gl_PointSize to a 1 px minimum — mirrored here as a
      // half-pixel radius floor — so every on-screen star paints as a tiny but
      // present speck and the far side never fades to sub-pixel. On a small
      // screen the speck is scaled down and the floor drops with it, so the
      // dust stays finer there instead of clamping back to the desktop size.
      var radius = (POINT_SIZE * (H / 2)) / depth / 2;
      var minRadius = DESKTOP_MIN_RADIUS;
      if (mobileView) {
        radius *= MOBILE_POINT_SCALE;
        minRadius = MOBILE_MIN_RADIUS;
      }
      if (radius < minRadius) radius = minRadius;

      // moveTo first so each arc starts its own subpath instead of being joined
      // to the previous speck by a stray line.
      ctx.moveTo(sx + radius, sy);
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  function tick(ts) {
    rafId = requestAnimationFrame(tick);
    if (lastTs === 0) { lastTs = ts; return; }
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (dt > 0.25) dt = 0.25; // a long stall must not fast-forward the spin
    rotX += SPIN_X * dt;
    rotY -= SPIN_Y * dt;
    draw();
  }

  function startLoop() {
    if (rafId || reducedMotion || typeof requestAnimationFrame !== 'function') return;
    lastTs = 0; // the next frame only records its timestamp
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  }

  // Repaint on resize (the framing and the face box are layout-dependent) and
  // hold the spin while the tab is hidden so nothing is drawn off-screen.
  function onResize() {
    resize();
    draw();
  }

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onResize, { passive: true });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  resize();    // size the canvas, pick the draw count, place the face box
  draw();      // paint the resting field immediately
  startLoop(); // ...then keep it turning
})();
