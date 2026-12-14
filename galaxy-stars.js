/**
 * Galaxy star-field — canvas port of the SpacePortfolio reference
 * (components/main/StarBackground.tsx).
 *
 * The reference uses react-three-fiber with:
 *   - ~1666 points inside a sphere of radius 1.2  (inSphere(4998 / 3, 1.2))
 *   - camera at z = 1, fov 75
 *   - camera rotation: rotation.x -= delta / 10, rotation.y -= delta / 15
 *   - group rotation z = PI / 4
 *   - PointMaterial: white, size 0.002, sizeAttenuation, depthWrite = false
 *
 * This vanilla port reproduces the same look with no dependencies and a
 * fixed, full-viewport canvas. Respects prefers-reduced-motion and pauses
 * while the tab is hidden.
 */
(function () {
  'use strict';

  var canvas = document.getElementById('galaxy-stars');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W = 0;
  var H = 0;

  // Reference proportions — exact port of the r3f scene.
  //   Float32Array(4998) / stride 3 -> 1666 star points inside a sphere r = 1.2
  //   PointMaterial size 0.002, sizeAttenuation, white
  // Each star is painted at a minimum one-pixel radius so it reads as a real
  // star rather than antialiasing away to a faint smudge.
  var STAR_COUNT = 1666;
  var RADIUS = 1.2;
  var GROUP_Z = Math.PI / 4;
  // The reference used fov 75, which projects only ~1080 of the 1666 stars onto
  // a 1440x900 viewport — the rest fall outside the frustum. A wider field of
  // view sees more of the same sphere at once: fov 105 lifts that to ~1380 on
  // desktop and ~980 on a phone while keeping the 1666-star pool untouched.
  var FOV = 105 * Math.PI / 180;
  var POINT_SIZE = 0.0026;

  // Exclusion zones for face, outfit, laptop, bottle
  var faceLeft, faceRight, faceTop, faceBottom;
  var outfitLeft, outfitRight, outfitTop, outfitBottom;
  var laptopLeft, laptopRight, laptopTop, laptopBottom;
  var bottleLeft, bottleRight, bottleTop, bottleBottom;

  // Star positions (x, y, z), uniformly distributed inside the sphere.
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

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Calculate precise exclusion zone for face ONLY
    // Allow particles everywhere else including outfit, laptop, bottle
    // Match current image size: 55% width, max-width 850px
    var imageWidth = Math.min(W * 0.55, 850);
    var imageLeft = W - imageWidth;
    var imageTop = (H - imageWidth * 0.56) / 2;

    // Face area ONLY (upper center of image) - very small
    faceLeft = imageLeft + imageWidth * 0.18;
    faceRight = imageLeft + imageWidth * 0.32;
    faceTop = imageTop + imageWidth * 0.12;
    faceBottom = imageTop + imageWidth * 0.28;

    // Disable other exclusion zones
    outfitLeft = 0;
    outfitRight = 0;
    outfitTop = 0;
    outfitBottom = 0;
    laptopLeft = 0;
    laptopRight = 0;
    laptopTop = 0;
    laptopBottom = 0;
    bottleLeft = 0;
    bottleRight = 0;
    bottleTop = 0;
    bottleBottom = 0;
  }

  // Camera sits at (0, 0, 1) looking at the origin.
  function focalLength() {
    return (H / 2) / Math.tan(FOV / 2);
  }

  var rotX = 0;
  var rotY = 0;

  function draw() {
    ctx.clearRect(0, 0, W, H);

    var f = focalLength();
    var cx = W / 2;
    var cy = H / 2;

    var currentRotX = rotX;
    var currentRotY = rotY;

    var cosY = Math.cos(currentRotY), sinY = Math.sin(currentRotY);
    var cosX = Math.cos(currentRotX), sinX = Math.sin(currentRotX);
    var cosZ = Math.cos(GROUP_Z), sinZ = Math.sin(GROUP_Z);

    // Every speck is added to one path and painted with a single fill(). Issuing
    // a beginPath/arc/fill per star meant ~1666 separate draw calls every frame,
    // which alone saturates the compositor on a phone. One fill of the same
    // disjoint circles rasterises identically.
    ctx.beginPath();

    for (var i = 0; i < STAR_COUNT; i++) {
      var x0 = stars[i * 3];
      var y0 = stars[i * 3 + 1];
      var z0 = stars[i * 3 + 2];

      // Rotate around X, then Y (the animated points rotation).
      var y1 = y0 * cosX - z0 * sinX;
      var z1 = y0 * sinX + z0 * cosX;

      var x2 = x0 * cosY + z1 * sinY;
      var z2 = -x0 * sinY + z1 * cosY;

      // Static group rotation around Z (PI / 4).
      var x3 = x2 * cosZ - y1 * sinZ;
      var y3 = x2 * sinZ + y1 * cosZ;

      // Distance from the camera along its view axis (-Z).
      var depth = 1 - z2;
      if (depth <= 0.2) continue;

      var scale = f / depth;
      var sx = cx + x3 * scale;
      var sy = cy + y3 * scale;

      if (sx < -12 || sx > W + 12 || sy < -12 || sy > H + 12) continue;

      // Check if star is in face exclusion zone
      if (sx >= faceLeft && sx <= faceRight && sy >= faceTop && sy <= faceBottom) {
        continue; // Skip particles in face area
      }

      // Check if star is in outfit exclusion zone
      if (sx >= outfitLeft && sx <= outfitRight && sy >= outfitTop && sy <= outfitBottom) {
        continue; // Skip particles in outfit area
      }

      // Check if star is in laptop exclusion zone
      if (sx >= laptopLeft && sx <= laptopRight && sy >= laptopTop && sy <= laptopBottom) {
        continue; // Skip particles in laptop area
      }

      // Check if star is in bottle exclusion zone
      if (sx >= bottleLeft && sx <= bottleRight && sy >= bottleTop && sy <= bottleBottom) {
        continue; // Skip particles in bottle area
      }

      // Size attenuation — mirrors three.js PointsMaterial:
      //   gl_PointSize = size * (height / 2) / depth  (a point *diameter*).
      // canvas arc() takes a radius, so half it.
      var radius = (POINT_SIZE * (H / 2)) / depth / 2;

      // A sub-pixel arc covers so little area that the fill antialiases it away
      // to a faint grey smudge — at radius 0.5 the whole 1666-star pool painted
      // as ~2 lit pixels per star, which is why the field read as "very low"
      // even though STAR_COUNT is 1666. Floor the radius at one CSS pixel so
      // every on-screen star paints as a crisp, clearly visible speck. This
      // only ever enlarges stars; none are added or dropped.
      if (radius < 1) radius = 1;

      // moveTo first so each arc starts its own subpath instead of being joined
      // to the previous speck by a stray line.
      ctx.moveTo(sx + radius, sy);
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  var running = true;
  var last = 0;
  var lastDraw = 0;
  var dirty = false; // a resize clears the canvas, so it needs one repaint regardless

  // This canvas is fixed behind the whole page, so every redraw is also the new
  // backdrop for each of the glass panels sitting on top of it — all of them have
  // to be re-blurred whenever a frame is painted. That is affordable on a desktop
  // GPU but not on a phone, so both concessions below apply on small screens only;
  // from 1024px up the field keeps spinning exactly as it always has.
  //
  // 1. The camera turns at about 6 deg/s, which a 30 fps repaint portrays
  //    identically — the rotation is still advanced by real elapsed time, so the
  //    drift is neither faster nor slower, only sampled half as often.
  // 2. The star field is only ever *looked at* in the hero. Past it the same dots
  //    are still on screen (the canvas is never cleared), but repainting them only
  //    feeds the glass panels' backdrop. So the last hero frame is left standing
  //    while the rest of the page is scrolled, and painting resumes on the way up.
  var lightCanvas = window.matchMedia && window.matchMedia('(max-width: 1023px)').matches;
  var FRAME_MS = lightCanvas ? 1000 / 30 : 0;

  var heroOnScreen = true;
  var hero = lightCanvas ? document.getElementById('home') : null;
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        heroOnScreen = entry.isIntersecting;
        if (entry.isIntersecting) { last = 0; lastDraw = 0; }
      });
    }, { threshold: 0 }).observe(hero);
  }

  function frame(now) {
    if (!running) return;

    var dt = last ? (now - last) / 1000 : 0;
    last = now;

    if (!reducedMotion) {
      rotX -= dt / 10; // reference: rotation.x -= delta / 10
      rotY -= dt / 15; // reference: rotation.y -= delta / 15
    }

    if (dirty || ((!hero || heroOnScreen) && (!lastDraw || now - lastDraw >= FRAME_MS))) {
      dirty = false;
      lastDraw = now;
      draw();
    }

    if (!reducedMotion) requestAnimationFrame(frame);
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      running = false;
    } else {
      running = true;
      last = 0;
      lastDraw = 0;
      requestAnimationFrame(frame);
    }
  });

  function onResize() {
    resize();
    dirty = true;
    // Without a running loop (reduced motion) nothing else will pick this up.
    if (reducedMotion) { dirty = false; draw(); }
  }

  window.addEventListener('resize', onResize, { passive: true });
  window.addEventListener('load', onResize, { passive: true });

  resize(); // Initial call to set up exclusion zone
  requestAnimationFrame(frame);
})();
