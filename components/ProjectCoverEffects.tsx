'use client';

/**
 * ProjectCoverEffects — port of initProjectCovers() in
 * public/three-d-effects.js.
 *
 * Projects are re-rendered from scratch on every search/filter (see
 * ProjectsSection), so the pointer handlers are delegated from the `#stack`
 * container instead of being re-bound per card. Only custom properties are
 * written (`--cov-x`, `--cov-y`, `--cov-ry`, `--cov-rx`); the real `transform`
 * stays in style.css so the reveal/hover transforms on `.card` are never
 * clobbered by an inline style.
 *
 * Gating is kept identical: the layer is a no-op under
 * `prefers-reduced-motion: reduce` and is further gated to fine pointers
 * (desktop) so touch visitors keep the flat design. The parallax travel is 2%
 * of the cover's own size and the rotation caps at ±2.5°, matching the
 * original. Renders nothing of its own.
 */

import { useEffect } from 'react';

const COVER_PROPS = ['--cov-x', '--cov-y', '--cov-ry', '--cov-rx'];

export default function ProjectCoverEffects() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reduced motion: leave the DOM untouched so the flat design renders as-is.
    if (reduce) return;

    const finePointer =
      window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    const stack = document.getElementById('stack');
    if (!stack) return;

    let current: HTMLElement | null = null; // the card currently under the pointer
    let pendCard: HTMLElement | null = null;
    let pendX = 0;
    let pendY = 0;
    let raf = 0;

    const clear = (card: HTMLElement) => {
      for (let i = 0; i < COVER_PROPS.length; i++) card.style.removeProperty(COVER_PROPS[i]);
    };

    const apply = () => {
      raf = 0;
      const card = pendCard;
      if (!card || !card.isConnected) return;

      const cover = card.querySelector<HTMLElement>('.cover');
      if (!cover) return;

      const r = cover.getBoundingClientRect();
      if (!r.width || !r.height) return;

      let kx = ((pendX - r.left) / r.width - 0.5) * 2;
      let ky = ((pendY - r.top) / r.height - 0.5) * 2;
      if (kx > 1) kx = 1;
      else if (kx < -1) kx = -1;
      if (ky > 1) ky = 1;
      else if (ky < -1) ky = -1;

      // 2% of the cover's own size: comfortably inside the 3% per-side margin
      // the image's 6% overscale provides, at any card width.
      card.style.setProperty('--cov-x', (kx * r.width * 0.02).toFixed(1) + 'px');
      card.style.setProperty('--cov-y', (ky * r.height * 0.02).toFixed(1) + 'px');
      card.style.setProperty('--cov-ry', (kx * 2.5).toFixed(2) + 'deg');
      card.style.setProperty('--cov-rx', (-ky * 2.5).toFixed(2) + 'deg');
    };

    const onMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const card = target && target.closest ? (target.closest('.card') as HTMLElement | null) : null;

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
    };

    const onLeave = () => {
      if (current) {
        clear(current);
        current = null;
      }
      pendCard = null;
    };

    stack.addEventListener('mousemove', onMove, { passive: true });
    stack.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      stack.removeEventListener('mousemove', onMove);
      stack.removeEventListener('mouseleave', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
      if (current) clear(current);
    };
  }, []);

  return null;
}
