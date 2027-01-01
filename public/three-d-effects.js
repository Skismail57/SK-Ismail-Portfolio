/**
 * three-d-effects.js — shared 3D interaction layer for the portfolio.
 *
 * Pure vanilla, no dependencies. Provides pointer-tracked 3D tilt with a
 * mouse-following glare highlight and a dynamic shadow offset, driven by the
 * `--mx`, `--my`, `--sh-x` and `--sh-y` custom properties that style.css reads.
 *
 * Gating: the module is a no-op when the visitor asks for reduced motion, and
 * pointer-only effects are additionally gated to fine pointers (desktop) so
 * touch visitors keep the flat, static design.
 *
 * Sections covered: Hero name, About (CSS only), My Skills, Qualification,
 * Gallery, Contact and Projects. (Contact is shapes-only and Projects is
 * cover-parallax-only — their other effects are pure CSS in style.css.)
 */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Reduced motion: leave the DOM untouched so the flat design renders as-is.
  if (reduce) return;

  /**
   * Bind pointer-tracked 3D tilt to an element.
   *
   * The element is rotated around X and Y by up to `max` degrees as the cursor
   * travels across it. A rAF gate keeps the work to one transform write per
   * frame; mouseleave clears the inline transform so CSS transitions it back.
   *
   * @param {HTMLElement} el
   * @param {{max?: number, shadow?: number, scale?: number}} [opts]
   */
  function bindTilt(el, opts) {
    opts = opts || {};
    var max = typeof opts.max === 'number' ? opts.max : 10;
    var shadow = typeof opts.shadow === 'number' ? opts.shadow : 0;
    var scale = typeof opts.scale === 'number' ? opts.scale : 1;

    var raf = 0;
    var rx = 0;
    var ry = 0;

    function apply() {
      raf = 0;
      var t = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
      if (scale !== 1) t += ' scale(' + scale + ')';
      el.style.transform = t;
    }

    function onMove(e) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;

      var px = (e.clientX - r.left) / r.width;   // 0 .. 1 across the element
      var py = (e.clientY - r.top) / r.height;   // 0 .. 1 down the element

      ry = (px - 0.5) * 2 * max;
      rx = -(py - 0.5) * 2 * max;

      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (py * 100).toFixed(1) + '%');

      if (shadow) {
        el.style.setProperty('--sh-x', ((px - 0.5) * 2 * shadow).toFixed(1));
        el.style.setProperty('--sh-y', ((py - 0.5) * 2 * shadow).toFixed(1));
      }

      if (!raf) raf = window.requestAnimationFrame(apply);
    }

    function reset() {
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
      el.style.transform = '';
    }

    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', reset, { passive: true });
  }

  /* ---------------------------------------------------------
     Hero — 3D tilt on the name
     The name carries an inline entrance animation, and CSS animations win
     over inline styles, so the entrance is finished (and cleared) before the
     tilt transform can take effect.
     --------------------------------------------------------- */
  function initHeroName() {
    var el = document.querySelector('.hero-text-container .hero-name');
    if (!el || el.dataset.tiltReady === '1') return;
    el.dataset.tiltReady = '1';

    var enabled = false;

    function enable() {
      if (enabled) return;
      enabled = true;

      // Clear the entrance animation so the tilt transform is not overridden
      // by the (fill-forwards) keyframes.
      el.style.animation = 'none';
      el.style.opacity = '1';

      el.classList.add('tilt-3d');
      bindTilt(el, { max: 14, scale: 1.02 });
    }

    // Arm only after the loader has gone: a timer started at page load fires
    // while the loader is still up and cancels the slide-in before it is seen.
    function arm() {
      el.addEventListener('animationend', enable, { once: true });
      window.setTimeout(enable, 2000); // safety net if the event is missed
    }
    if (document.body.classList.contains('site-in')) arm();
    else document.addEventListener('preloader:done', arm, { once: true });
  }

  /* ---------------------------------------------------------
     My Skills — tilt + glare + dynamic shadow on each card
     --------------------------------------------------------- */
  function initServiceCards() {
    var cards = document.querySelectorAll('.services-grid .service-card');
    for (var i = 0; i < cards.length; i++) {
      bindTilt(cards[i], { max: 9, shadow: 18 });
    }
  }

  /* ---------------------------------------------------------
     Qualification — flip cards

     Each entry only ships one face, so a detail face is generated at runtime
     from that same entry (icon, title, institution, year) rather than being
     duplicated in the markup. The generated card keeps the exact position of
     the original column, so the responsive grid ordering still applies.
     --------------------------------------------------------- */
  function buildQualificationCard(col) {
    var titleEl = col.querySelector('.qualification-title');
    var subEl = col.querySelector('.qualification-subtitle');
    var calEl = col.querySelector('.qualification-calendar');
    var iconEl = col.querySelector('.qualification-logo i');

    var titleHTML = titleEl ? titleEl.innerHTML : '';
    var subText = subEl ? subEl.textContent : '';
    var calText = calEl ? calEl.textContent : '';
    var iconClass = iconEl ? iconEl.className : 'fas fa-award';

    var card = document.createElement('div');
    card.className = 'qualification-card';

    var flip = document.createElement('div');
    flip.className = 'qualification-flip';

    var front = document.createElement('div');
    front.className = 'qualification-face qualification-front';
    while (col.firstChild) front.appendChild(col.firstChild);

    var back = document.createElement('div');
    back.className = 'qualification-face qualification-back';

    var label = document.createElement('span');
    label.className = 'qualification-back-label';
    label.textContent = 'Details';

    var logo = document.createElement('div');
    logo.className = 'qualification-logo';
    var icon = document.createElement('i');
    icon.className = iconClass;
    logo.appendChild(icon);

    var title = document.createElement('p');
    title.className = 'qualification-back-title';
    title.innerHTML = titleHTML;

    var sub = document.createElement('p');
    sub.className = 'qualification-back-sub';
    sub.textContent = subText;

    var cal = document.createElement('p');
    cal.className = 'qualification-back-cal';
    cal.textContent = calText;

    back.appendChild(label);
    back.appendChild(logo);
    back.appendChild(title);
    back.appendChild(sub);
    back.appendChild(cal);

    flip.appendChild(front);
    flip.appendChild(back);
    card.appendChild(flip);

    return card;
  }

  function initQualificationFlips() {
    var items = document.querySelectorAll('.qualification-data');

    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (item.dataset.flipReady === '1') continue;

      // The entry text lives in whichever column holds the title; the other
      // columns carry the timeline node and connector.
      var col = null;
      var kids = item.children;
      for (var j = 0; j < kids.length; j++) {
        if (kids[j].querySelector('.qualification-title')) {
          col = kids[j];
          break;
        }
      }
      if (!col) continue;

      item.dataset.flipReady = '1';
      item.replaceChild(buildQualificationCard(col), col);
    }

    // Touch visitors have no hover, so a tap toggles the detail face instead.
    if (!finePointer) {
      var cards = document.querySelectorAll('.qualification-card');
      for (var k = 0; k < cards.length; k++) {
        (function (card) {
          card.addEventListener('click', function () {
            card.classList.toggle('is-flipped');
          });
        })(cards[k]);
      }
    }
  }

  /* ---------------------------------------------------------
     Gallery — coverflow carousel, certificate flip, reflection and
     parallax.

     Every extra layer is generated at runtime and is fully reversible,
     so touch and reduced-motion visitors keep the original horizontal
     gallery. The item transform is written as custom properties (CSS
     turns them into the real transform) which keeps the `!important`
     reveal rules in style.css from winning the cascade.
     --------------------------------------------------------- */
  /* The coverflow is now built on phones and tablets too, not just desktop.
     CSS picks the layout: the desktop block in style.css is gated to
     (hover:hover) and (pointer:fine) and (min-width:1024px), and the phone/
     tablet block appended to gallery.css is gated to (max-width:1023px),
     (hover:none). Those two media queries cover every real device, so
     `.cf-ready` can be built unconditionally and exactly one block styles it
     at a time. */
  function galleryCoverflow() {
    return true;
  }

  function buildGalleryItem(item) {
    if (item.dataset.cfBuilt === '1') return;

    var img = item.querySelector('img');
    if (!img) return;
    var selectedSrc = img.currentSrc || img.src;
    var picture = img.closest('picture');
    var webpSource = picture && picture.querySelector('source[type="image/webp"]');
    var webpSupported = false;
    if (webpSource && webpSource.getAttribute('srcset')) {
      try {
        webpSupported = document.createElement('canvas')
          .toDataURL('image/webp')
          .indexOf('data:image/webp') === 0;
      } catch (e) {
        webpSupported = false;
      }
    }
    if (webpSupported) {
      selectedSrc = webpSource.getAttribute('srcset').trim().split(/\s+/)[0];
      selectedSrc = new URL(selectedSrc, document.baseURI).href;
    }
    if (selectedSrc && img.src !== selectedSrc) img.src = selectedSrc;

    var nameEl = item.querySelector('.certificate-name');
    var name = nameEl ? nameEl.textContent.trim() : '';
    var achievement = item.dataset.category === 'achievement';

    var flip = document.createElement('div');
    flip.className = 'gallery-flip';

    var front = document.createElement('div');
    front.className = 'gallery-face gallery-face--front';
    front.appendChild(img);          // the real image moves into the front face

    var back = document.createElement('div');
    back.className = 'gallery-face gallery-face--back';

    var chip = document.createElement('span');
    chip.className = 'gallery-back-chip';
    chip.textContent = achievement ? 'Achievement' : 'Course';

    var icon = document.createElement('i');
    icon.className = 'gallery-back-icon fas ' + (achievement ? 'fa-trophy' : 'fa-certificate');
    icon.setAttribute('aria-hidden', 'true');

    var backName = document.createElement('p');
    backName.className = 'gallery-back-name';
    backName.textContent = name;

    var hint = document.createElement('span');
    hint.className = 'gallery-back-hint';
    hint.textContent = 'Click to view';

    back.appendChild(chip);
    back.appendChild(icon);
    back.appendChild(backName);
    back.appendChild(hint);

    flip.appendChild(front);
    flip.appendChild(back);

    // A duplicated, vertically mirrored copy for the reflection band.
    var reflection = document.createElement('div');
    reflection.className = 'gallery-reflection';
    reflection.setAttribute('aria-hidden', 'true');

    var mirror = document.createElement('img');
    mirror.src = selectedSrc || img.getAttribute('src') || '';
    mirror.alt = '';
    mirror.loading = 'lazy';
    mirror.decoding = 'async';
    reflection.appendChild(mirror);

    if (nameEl) {
      item.insertBefore(flip, nameEl);
      item.insertBefore(reflection, nameEl);
    } else {
      item.appendChild(flip);
      item.appendChild(reflection);
    }

    item.dataset.cfBuilt = '1';
    item.classList.add('cf-ready');
  }

  function teardownGalleryItem(item) {
    if (item.dataset.cfBuilt !== '1') return;

    var nameEl = item.querySelector('.certificate-name');
    var flip = item.querySelector('.gallery-flip');
    var reflection = item.querySelector('.gallery-reflection');

    if (flip) {
      var img = flip.querySelector('img');
      if (img) {
        if (nameEl) item.insertBefore(img, nameEl);
        else item.appendChild(img);
      }
      item.removeChild(flip);
    }
    if (reflection) item.removeChild(reflection);

    item.classList.remove('cf-ready', 'is-center');

    var props = ['--cf-tx', '--cf-tz', '--cf-ry', '--cf-sc', '--cf-op', '--cf-px'];
    for (var i = 0; i < props.length; i++) item.style.removeProperty(props[i]);

    delete item.dataset.cfBuilt;
  }

  function initGallery3D() {
    var section = document.getElementById('gallery');
    var scroll = document.getElementById('scrollGallery');
    var track = document.getElementById('galleryTrack');
    if (!section || !scroll || !track) return;

    var found = track.querySelectorAll('.gallery-item');
    if (!found.length) return;

    var items = [];
    for (var i = 0; i < found.length; i++) items.push(found[i]);

    var rafId = 0;
    var inView = false;
    var built = false;
    // Last measured horizontal position of the track. The coverflow layout
    // depends only on that value, so the per-card pass below is skipped on every
    // frame where it has not moved (a vertical page scroll, for instance).
    var lastLeft = null;

    // Reads use offsetLeft/offsetWidth (layout metrics) rather than
    // getBoundingClientRect, because our own transform would otherwise
    // feed back into the measurement and make the cards oscillate.
    function update() {
      var trackRect = track.getBoundingClientRect();
      var trackOffsetLeft = track.offsetLeft;
      var scrollRect = scroll.getBoundingClientRect();
      if (!scrollRect.width) return false;

      var cx = scrollRect.left + scrollRect.width / 2;

      var n = items.length;
      var widths = new Array(n);
      var lefts = new Array(n);
      var unit = 0;

      for (var i = 0; i < n; i++) {
        widths[i] = items[i].offsetWidth;
        lefts[i] = trackRect.left + (items[i].offsetLeft - trackOffsetLeft);
        if (!unit && widths[i]) unit = widths[i];
      }
      // No card could be measured yet (the section has not been laid out), so
      // this pass would write nothing. Report failure so the caller retries on
      // the next frame rather than latching a stale "nothing changed".
      if (!unit) return false;

      for (var j = 0; j < n; j++) {
        var el = items[j];
        var w = widths[j];

        if (!w) {
          if (el.classList.contains('is-center')) el.classList.remove('is-center');
          continue;
        }

        var d = (lefts[j] + w / 2 - cx) / unit;
        if (d > 2.6) d = 2.6; else if (d < -2.6) d = -2.6;

        var ad = d < 0 ? -d : d;
        var depth = ad > 2 ? 2 : ad;

        // Parallax travel stays under the image's own 15px margin, so no
        // part of the certificate is ever clipped by the flip frame.
        var px = -d * 8;
        if (px > 8) px = 8; else if (px < -8) px = -8;

        el.style.setProperty('--cf-tx', (-d * 22).toFixed(1) + 'px');
        el.style.setProperty('--cf-tz', (-depth * 110).toFixed(1) + 'px');
        el.style.setProperty('--cf-ry', (-d * 26).toFixed(2) + 'deg');
        el.style.setProperty('--cf-sc', (1 - depth * 0.05).toFixed(3));
        el.style.setProperty('--cf-op', (1 - depth * 0.22).toFixed(3));
        el.style.setProperty('--cf-px', px.toFixed(2) + 'px');

        var centre = ad < 0.45;
        if (el.classList.contains('is-center') !== centre) el.classList.toggle('is-center', centre);
      }

      return true;
    }

    function tick() {
      rafId = window.requestAnimationFrame(tick);
      // One cheap measurement decides whether anything changed. The track only
      // moves horizontally when the slide transform or the drag-scroll moves it,
      // so a plain vertical scroll leaves it put — and re-reading every card's
      // offset and re-writing six custom properties per card for an unchanged
      // frame is the layout thrash that made phones stutter.
      var left = track.getBoundingClientRect().left;
      if (lastLeft !== null && Math.abs(left - lastLeft) < 0.5) return;
      // Only remember the position once a pass has really been applied, so a
      // frame that could not measure (a zero-width container) is retried on the
      // next frame instead of being cached as "nothing changed".
      if (update()) lastLeft = left;
    }

    function start() {
      if (rafId || !built) return;
      // Force a fresh pass: the track may have been repositioned while stopped.
      lastLeft = null;
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function enable() {
      if (built) return;
      for (var i = 0; i < items.length; i++) buildGalleryItem(items[i]);
      built = true;
      if (inView && !document.hidden) start();
    }

    function disable() {
      stop();
      if (!built) return;
      for (var i = 0; i < items.length; i++) teardownGalleryItem(items[i]);
      built = false;
    }

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
        if (inView && !document.hidden) start();
        else stop();
      }, { rootMargin: '150px 0px' }).observe(section);
    } else {
      inView = true;
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop();
      else if (inView) start();
    });

    var wasDesktop = galleryCoverflow();
    if (wasDesktop) enable();

    window.addEventListener('resize', function () {
      var nowDesktop = galleryCoverflow();
      if (nowDesktop === wasDesktop) return;
      wasDesktop = nowDesktop;
      if (nowDesktop) enable();
      else disable();
    });

    var motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion && motion.addEventListener) {
      motion.addEventListener('change', function () {
        if (motion.matches) disable();
        else if (galleryCoverflow()) enable();
      });
    }
  }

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
      initHeroName();
      initServiceCards();
      initProjectCovers();
      initContactAvatar();
    }

    initQualificationFlips();
    initGallery3D();
    initContactParticles();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
