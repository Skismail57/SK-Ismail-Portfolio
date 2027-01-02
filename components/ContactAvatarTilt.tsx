'use client';

/**
 * ContactAvatarTilt — port of initContactAvatar() in
 * public/three-d-effects.js.
 *
 * The profile photo is tilted towards the cursor across the whole left column.
 * Only the `--av-rx` / `--av-ry` custom properties are written, so the
 * perspective, the holographic glow and the scan sweep stay in CSS and the
 * element's own entrance animation still owns `transform` until it ends.
 * style.css only tilts the avatar while three-scenes.js holds the
 * `.contact-3d-on` class on the section, so this layer stays a pure property
 * writer and never touches that class.
 *
 * Gating is kept identical: the layer is a no-op under
 * `prefers-reduced-motion: reduce` and is gated to fine pointers (desktop), so
 * the original only ran it when `finePointer` was true. The tilt caps at ±20°
 * yaw and ±16° pitch, matching the original. Renders nothing of its own.
 */

import { useEffect } from 'react';

export default function ContactAvatarTilt() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reduced motion: leave the DOM untouched so the flat design renders as-is.
    if (reduce) return;

    const finePointer =
      window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    const host = document.querySelector<HTMLElement>('#contact .contact-left');
    const avatar = document.querySelector<HTMLElement>('#contact .profile-image');
    if (!host || !avatar) return;

    let raf = 0;
    let rx = 0;
    let ry = 0;

    const apply = () => {
      raf = 0;
      avatar.style.setProperty('--av-rx', rx.toFixed(2) + 'deg');
      avatar.style.setProperty('--av-ry', ry.toFixed(2) + 'deg');
    };

    const aim = (e: MouseEvent) => {
      const r = host.getBoundingClientRect();
      if (!r.width || !r.height) return;

      let px = ((e.clientX - r.left) / r.width - 0.5) * 2;
      let py = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (px > 1) px = 1;
      else if (px < -1) px = -1;
      if (py > 1) py = 1;
      else if (py < -1) py = -1;

      ry = px * 20;
      rx = -py * 16;
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    const onLeave = () => {
      rx = 0;
      ry = 0;
      if (!raf) raf = window.requestAnimationFrame(apply);
    };

    host.addEventListener('mousemove', aim, { passive: true });
    host.addEventListener('mouseleave', onLeave, { passive: true });

    return () => {
      host.removeEventListener('mousemove', aim);
      host.removeEventListener('mouseleave', onLeave);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return null;
}
