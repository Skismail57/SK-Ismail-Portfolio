'use client';

/**
 * ContactParticles — port of initContactParticles() in
 * public/three-d-effects.js.
 *
 * A successful submit releases a burst of message particles from the send
 * button. The points live in 3D and are projected onto a throwaway Canvas2D
 * layer that is created on demand and removed when the burst dies, so nothing
 * is kept alive between sends and no WebGL context is taken.
 *
 * Contract kept intact: the burst is published as `window.__contactBurst`, and
 * ContactSection.handleSubmit calls it after the paper-plane gesture, exactly as
 * the original module did. Gating is kept identical — the layer is a no-op under
 * `prefers-reduced-motion: reduce` (the original returned before this ran), and
 * it is not gated on pointer type. Renders nothing of its own.
 */

import { useEffect } from 'react';

const COLORS = ['#31dcff', '#a855ff', '#ffd700', '#f1dfff'];
const FOCAL = 340; // px; larger = flatter projection
const COUNT = 96;

type Burst = { canvas: HTMLCanvasElement; raf: number };

export default function ContactParticles() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reduced motion: leave the DOM untouched, matching the original module.
    if (reduce) return;

    const host = document.querySelector<HTMLElement>('#contact .contact-right');
    const button = document.querySelector<HTMLButtonElement>('#contactForm button[type="submit"]');
    if (!host || !button) return;

    const active = new Set<Burst>();

    const burst = () => {
      const hostRect = host.getBoundingClientRect();
      const btnRect = button.getBoundingClientRect();
      if (!hostRect.width || !hostRect.height) return;

      const canvas = document.createElement('canvas');
      canvas.className = 'contact-burst';
      canvas.setAttribute('aria-hidden', 'true');
      host.appendChild(canvas);

      const state: Burst = { canvas, raf: 0 };
      active.add(state);

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = hostRect.width;
      const h = hostRect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        active.delete(state);
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
        return;
      }
      ctx.scale(dpr, dpr);

      const ox = btnRect.left - hostRect.left + btnRect.width / 2;
      const oy = btnRect.top - hostRect.top + btnRect.height / 2;

      const parts: {
        x: number; y: number; z: number;
        vx: number; vy: number; vz: number;
        color: string; size: number; life: number;
      }[] = [];
      for (let i = 0; i < COUNT; i++) {
        const a = Math.random() * Math.PI * 2;
        const tilt = (Math.random() * 0.86 + 0.14) * Math.PI;
        const sp = 90 + Math.random() * 200;
        parts.push({
          x: 0, y: 0, z: 0,
          vx: Math.sin(tilt) * Math.cos(a) * sp,
          vy: Math.sin(tilt) * Math.sin(a) * sp - 40,
          vz: Math.cos(tilt) * sp * 0.55,
          color: COLORS[i % COLORS.length],
          size: 1.3 + Math.random() * 2.1,
          life: 0,
        });
      }

      let prev = 0;

      const frame = (now: number) => {
        if (!prev) prev = now;
        const dt = Math.min((now - prev) / 1000, 0.05);
        prev = now;

        ctx.clearRect(0, 0, w, h);

        let alive = 0;
        for (let i = 0; i < parts.length; i++) {
          const p = parts[i];
          p.life += dt;
          if (p.life > 1.5) continue;

          p.vy += 260 * dt; // gravity, screen-down
          p.vx *= 0.985;
          p.vy *= 0.985;
          p.vz *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;

          const k = FOCAL / Math.max(60, FOCAL + p.z);
          const sx = ox + p.x * k;
          const sy = oy + p.y * k;
          if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) continue;

          alive++;
          const fade = 1 - p.life / 1.5;
          ctx.globalAlpha = fade * Math.min(1, k * 1.4);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(sx, sy, p.size * k * fade, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        if (alive) state.raf = window.requestAnimationFrame(frame);
        else {
          if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
          active.delete(state);
        }
      };

      state.raf = window.requestAnimationFrame(frame);
    };

    const api = window as unknown as { __contactBurst?: () => void };
    api.__contactBurst = burst;

    return () => {
      active.forEach((b) => {
        if (b.raf) window.cancelAnimationFrame(b.raf);
        if (b.canvas.parentNode) b.canvas.parentNode.removeChild(b.canvas);
      });
      active.clear();
      if (api.__contactBurst === burst) delete api.__contactBurst;
    };
  }, []);

  return null;
}
