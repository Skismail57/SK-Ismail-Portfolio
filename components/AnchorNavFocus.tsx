'use client';

/**
 * AnchorNavFocus — port of `anchorNavFocus` from public/script.js.
 *
 * In-page jumps keep keyboard and screen-reader users oriented by moving focus
 * to the destination heading. `preventScroll` stops this from fighting the
 * browser's own scroll-to-anchor (or the CSS `scroll-padding-top` offset).
 *
 * The page scrolls smoothly (`html { scroll-behavior: smooth }`), so the heading
 * is still off-screen when the click handler returns — and a browser silently
 * ignores `focus()` on an element outside the viewport. Focus is therefore
 * applied once the scroll has carried the heading into view.
 */

import { useEffect } from 'react';

export default function AnchorNavFocus() {
  useEffect(() => {
    const focusWhenInView = (el: HTMLElement, link: Element) => {
      const height = window.innerHeight || document.documentElement.clientHeight;
      const deadline = performance.now() + 2500;

      const attempt = () => {
        const active = document.activeElement;
        // Give up if the user has moved focus somewhere meaningful in the meantime.
        if (active && active !== document.body && active !== link && active !== el) return;

        const rect = el.getBoundingClientRect();
        if (rect.top < height && rect.bottom > 0) {
          try {
            el.focus({ preventScroll: true });
          } catch {
            el.focus();
          }
          if (document.activeElement === el) return;
        }
        if (performance.now() < deadline) requestAnimationFrame(attempt);
      };
      attempt();
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const link = target && target.closest ? target.closest('a[href^="#"]') : null;
      if (!link || (link as HTMLAnchorElement).target === '_blank') return;
      const id = (link.getAttribute('href') || '').slice(1);
      if (!id) return;
      const el = document.getElementById(id);
      if (!el) return;
      const focusTarget = (el.querySelector('h1, h2, .section-title') as HTMLElement | null) || el;
      if (!focusTarget.hasAttribute('tabindex')) focusTarget.setAttribute('tabindex', '-1');
      focusWhenInView(focusTarget, link);
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
