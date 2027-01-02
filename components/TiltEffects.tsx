'use client';

/**
 * TiltEffects — port of the pointer-tracked tilt groups in
 * public/three-d-effects.js: the shared `bindTilt` helper, the hero-name tilt
 * (`initHeroName`) and the skills-card tilt (`initServiceCards`).
 *
 * Gating is kept identical: the whole layer is a no-op under
 * `prefers-reduced-motion: reduce`, and these two groups are further gated to
 * fine pointers (desktop) so touch visitors keep the flat design.
 *
 * Every angle, custom property and timing matches the original:
 *   - hero name:  max 14°, scale 1.02, armed after the loader hands over
 *                 (`preloader:done`) and enabled when its entrance animation
 *                 ends — the entrance is cleared first because CSS animations
 *                 would otherwise win over the inline tilt transform;
 *   - skill card: max 9°, 18px dynamic shadow offset.
 *
 * The element is rotated through the inline `transform` while the glare
 * (`--mx`/`--my`) and shadow offset (`--sh-x`/`--sh-y`) go to the custom
 * properties style.css reads. Renders nothing of its own.
 */

import { useEffect } from 'react';

type TiltOpts = { max?: number; shadow?: number; scale?: number };

/** Port of bindTilt(): returns its own teardown so the effect can undo it. */
function bindTilt(el: HTMLElement, opts: TiltOpts = {}): () => void {
  const max = typeof opts.max === 'number' ? opts.max : 10;
  const shadow = typeof opts.shadow === 'number' ? opts.shadow : 0;
  const scale = typeof opts.scale === 'number' ? opts.scale : 1;

  let raf = 0;
  let rx = 0;
  let ry = 0;

  const apply = () => {
    raf = 0;
    let t = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    if (scale !== 1) t += ` scale(${scale})`;
    el.style.transform = t;
  };

  const onMove = (e: MouseEvent) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;

    const px = (e.clientX - r.left) / r.width; // 0 .. 1 across the element
    const py = (e.clientY - r.top) / r.height; // 0 .. 1 down the element

    ry = (px - 0.5) * 2 * max;
    rx = -(py - 0.5) * 2 * max;

    el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (py * 100).toFixed(1) + '%');

    if (shadow) {
      el.style.setProperty('--sh-x', ((px - 0.5) * 2 * shadow).toFixed(1));
      el.style.setProperty('--sh-y', ((py - 0.5) * 2 * shadow).toFixed(1));
    }

    if (!raf) raf = window.requestAnimationFrame(apply);
  };

  const reset = () => {
    if (raf) {
      window.cancelAnimationFrame(raf);
      raf = 0;
    }
    el.style.transform = '';
  };

  el.addEventListener('mousemove', onMove, { passive: true });
  el.addEventListener('mouseleave', reset, { passive: true });

  return () => {
    el.removeEventListener('mousemove', onMove);
    el.removeEventListener('mouseleave', reset);
    if (raf) window.cancelAnimationFrame(raf);
    el.style.removeProperty('--mx');
    el.style.removeProperty('--my');
    el.style.removeProperty('--sh-x');
    el.style.removeProperty('--sh-y');
    el.style.transform = '';
  };
}

export default function TiltEffects() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reduced motion: leave the DOM untouched so the flat design renders as-is.
    if (reduce) return;

    const finePointer =
      window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const cleanups: Array<() => void> = [];

    if (finePointer) {
      /* Hero — 3D tilt on the name. */
      const el = document.querySelector<HTMLElement>('.hero-text-container .hero-name');
      if (el) {
        let enabled = false;
        let timer = 0;

        const enable = () => {
          if (enabled) return;
          enabled = true;
          window.clearTimeout(timer);

          // Clear the entrance animation so the tilt transform is not overridden
          // by the (fill-forwards) keyframes.
          el.style.animation = 'none';
          el.style.opacity = '1';

          el.classList.add('tilt-3d');
          cleanups.push(bindTilt(el, { max: 14, scale: 1.02 }));
        };

        // Arm only after the loader has gone: a timer started at page load fires
        // while the loader is still up and cancels the slide-in before it is seen.
        const arm = () => {
          el.addEventListener('animationend', enable, { once: true });
          timer = window.setTimeout(enable, 2000); // safety net if the event is missed
        };

        if (document.body.classList.contains('site-in')) arm();
        else document.addEventListener('preloader:done', arm, { once: true });

        cleanups.push(() => {
          document.removeEventListener('preloader:done', arm);
          el.removeEventListener('animationend', enable);
          window.clearTimeout(timer);
        });
      }

      /* My Skills — tilt + glare + dynamic shadow on each card. */
      document.querySelectorAll<HTMLElement>('.services-grid .service-card').forEach((card) => {
        cleanups.push(bindTilt(card, { max: 9, shadow: 18 }));
      });
    }

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return null;
}
