/**
 * three-d-effects.js — shared 3D interaction layer for the portfolio.
 *
 * Pure vanilla, no dependencies. The effects left here write custom properties
 * that style.css reads (for example the gallery coverflow's `--cf-*` and the
 * contact avatar's `--av-*`) plus rAF-gated transforms, so they never have to
 * fight the CSS cascade.
 *
 * Gating: the module is a no-op when the visitor asks for reduced motion, and
 * pointer-only effects are additionally gated to fine pointers (desktop) so
 * touch visitors keep the flat, static design.
 *
 * Still owned here: the Projects cover parallax, the Contact avatar tilt and
 * the Contact particle burst. The hero-name and skills-card tilt live in
 * components/TiltEffects.tsx and the gallery coverflow in
 * components/Gallery3DEffects.tsx.
 */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Reduced motion: leave the DOM untouched so the flat design renders as-is.
  if (reduce) return;

  /* Hero-name tilt and skills-card tilt moved to
     components/TiltEffects.tsx. The shared bindTilt helper went with them. */

  /* Gallery coverflow (galleryCoverflow, buildGalleryItem, teardownGalleryItem
     and initGallery3D) moved to components/Gallery3DEffects.tsx. */

  /* ---------------------------------------------------------
     Projects — 3D parallax on the cover

     Cards are re-rendered from scratch on every search/filter, so the
     pointer handlers are delegated from the stack container instead of
     being re-bound per card. Only custom properties are written; the
     real `transform` stays in style.css so the reveal/hover transforms
     on `.card` are never clobbered by an inline style.
     --------------------------------------------------------- */
  function initProjectCovers() {
    var stack = document.getElementById('stack');
    if (!stack) return;

    var COVER_PROPS = ['--cov-x', '--cov-y', '--cov-ry', '--cov-rx'];
    var current = null;     // the card currently under the pointer
    var pendCard = null;
    var pendX = 0;
    var pendY = 0;
    var raf = 0;

    function clear(card) {
      for (var i = 0; i < COVER_PROPS.length; i++) card.style.removeProperty(COVER_PROPS[i]);
    }

    function apply() {
      raf = 0;
      var card = pendCard;
      if (!card || !card.isConnected) return;

      var cover = card.querySelector('.cover');
      if (!cover) return;

      var r = cover.getBoundingClientRect();
      if (!r.width || !r.height) return;

      var kx = ((pendX - r.left) / r.width - 0.5) * 2;
      var ky = ((pendY - r.top) / r.height - 0.5) * 2;
      if (kx > 1) kx = 1; else if (kx < -1) kx = -1;
      if (ky > 1) ky = 1; else if (ky < -1) ky = -1;

      // 2% of the cover's own size: comfortably inside the 3% per-side
      // margin the image's 6% overscale provides, at any card width.
      card.style.setProperty('--cov-x', (kx * r.width * 0.02).toFixed(1) + 'px');
      card.style.setProperty('--cov-y', (ky * r.height * 0.02).toFixed(1) + 'px');
      card.style.setProperty('--cov-ry', (kx * 2.5).toFixed(2) + 'deg');
      card.style.setProperty('--cov-rx', (-ky * 2.5).toFixed(2) + 'deg');
    }

    stack.addEventListener('mousemove', function (e) {
      var card = e.target.closest ? e.target.closest('.card') : null;

      if (current && current !== card) {
        clear(current);
        current = null;
      }
      if (!card) {
        pendCard = null;
        return;
      }

      current = card;
      pendCard = card;
      pendX = e.clientX;
      pendY = e.clientY;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }, { passive: true });

    stack.addEventListener('mouseleave', function () {
      if (current) {
        clear(current);
        current = null;
      }
      pendCard = null;
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Contact — 3D holographic avatar

     The profile photo is tilted towards the cursor across the whole left
     column. Only the `--av-rx` / `--av-ry` custom properties are written, so
     the perspective, the holographic glow and the scan sweep stay in CSS and
     the element's own entrance animation still owns `transform` until it ends.
     --------------------------------------------------------- */
  function initContactAvatar() {
    var host = document.querySelector('#contact .contact-left');
    var avatar = document.querySelector('#contact .profile-image');
    if (!host || !avatar) return;

    var raf = 0;
    var rx = 0;
    var ry = 0;

    function apply() {
      raf = 0;
      avatar.style.setProperty('--av-rx', rx.toFixed(2) + 'deg');
      avatar.style.setProperty('--av-ry', ry.toFixed(2) + 'deg');
    }

    function aim(e) {
      var r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;

      var px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      var py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (px > 1) px = 1; else if (px < -1) px = -1;
      if (py > 1) py = 1; else if (py < -1) py = -1;

      ry = px * 20;
      rx = -py * 16;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }

    host.addEventListener('mousemove', aim, { passive: true });
    host.addEventListener('mouseleave', function () {
      rx = 0;
      ry = 0;
      if (!raf) raf = window.requestAnimationFrame(apply);
    }, { passive: true });
  }

  /* ---------------------------------------------------------
     Contact — 3D message particles

     A successful submit releases a burst of message particles from the send
     button. The points live in 3D and are projected onto a throwaway
     Canvas2D layer that is created on demand and removed when the burst
     dies, so nothing is kept alive between sends and no WebGL context is
     taken from the Phase 11 budget.
     --------------------------------------------------------- */
  function initContactParticles() {
    var host = document.querySelector('#contact .contact-right');
    var button = document.querySelector('#contactForm button[type="submit"]');
    if (!host || !button) return;

    var COLORS = ['#31dcff', '#a855ff', '#ffd700', '#f1dfff'];
    var FOCAL = 340;   // px; larger = flatter projection
    var COUNT = 96;

    function burst() {
      var hostRect = host.getBoundingClientRect();
      var btnRect = button.getBoundingClientRect();
      if (!hostRect.width || !hostRect.height) return;

      var canvas = document.createElement('canvas');
      canvas.className = 'contact-burst';
      canvas.setAttribute('aria-hidden', 'true');
      host.appendChild(canvas);

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = hostRect.width;
      var h = hostRect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      var ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      var ox = btnRect.left - hostRect.left + btnRect.width / 2;
      var oy = btnRect.top - hostRect.top + btnRect.height / 2;

      var parts = [];
      for (var i = 0; i < COUNT; i++) {
        var a = Math.random() * Math.PI * 2;
        var tilt = (Math.random() * 0.86 + 0.14) * Math.PI;
        var sp = 90 + Math.random() * 200;
        parts.push({
          x: 0, y: 0, z: 0,
          vx: Math.sin(tilt) * Math.cos(a) * sp,
          vy: Math.sin(tilt) * Math.sin(a) * sp - 40,
          vz: Math.cos(tilt) * sp * 0.55,
          color: COLORS[i % COLORS.length],
          size: 1.3 + Math.random() * 2.1,
          life: 0
        });
      }

      var prev = 0;
      var raf = 0;

      function frame(now) {
        if (!prev) prev = now;
        var dt = Math.min((now - prev) / 1000, 0.05);
        prev = now;

        ctx.clearRect(0, 0, w, h);

        var alive = 0;
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          p.life += dt;
          if (p.life > 1.5) continue;

          p.vy += 260 * dt;              // gravity, screen-down
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.vz *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;

          var k = FOCAL / Math.max(60, FOCAL + p.z);
          var sx = ox + p.x * k;
          var sy = oy + p.y * k;
          if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

          alive++;
          var fade = 1 - p.life / 1.5;
          ctx.globalAlpha = fade * Math.min(1, k * 1.4);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * k * fade, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (alive) raf = window.requestAnimationFrame(frame);
        else if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }

      raf = window.requestAnimationFrame(frame);
    }

    window.__contactBurst = burst;
  }

  function init() {
    if (finePointer) {
      initProjectCovers();
      initContactAvatar();
    }

    initContactParticles();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
