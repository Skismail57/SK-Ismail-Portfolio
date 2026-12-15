/* ==========================================================================
   Technical Skills (#services) — standalone script
   Pointer-tracked 3D tilt + cursor glare for the .service-card elements.
   No-op on touch devices and when the visitor prefers reduced motion.

   The stylesheet reads the --mx / --my / --sh-x / --sh-y custom properties
   that this script writes.
   ========================================================================== */
(function () {
  'use strict';

  var reduce = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  function bindTilt(el, opts) {
    opts = opts || {};
    var max = typeof opts.max === 'number' ? opts.max : 10;
    var shadow = typeof opts.shadow === 'number' ? opts.shadow : 0;
    var raf = 0, rx = 0, ry = 0;

    function apply() {
      raf = 0;
      el.style.transform = 'rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg)';
    }
    function onMove(e) {
      var r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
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
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      el.style.transform = '';
    }

    el.addEventListener('mousemove', onMove, { passive: true });
    el.addEventListener('mouseleave', reset, { passive: true });
  }

  function initServiceCards() {
    var cards = document.querySelectorAll('.services-grid .service-card');
    for (var i = 0; i < cards.length; i++) {
      bindTilt(cards[i], { max: 9, shadow: 18 });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initServiceCards);
  } else {
    initServiceCards();
  }
})();
