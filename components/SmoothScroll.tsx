'use client';

/**
 * SmoothScroll — port of the "Smooth Scrolling" block in public/script.js.
 *
 * Every in-page `a[href^="#"]` click is intercepted and turned into a smooth
 * `scrollIntoView`. `html { scroll-behavior: smooth }` covers most of this, but
 * the explicit call keeps the behaviour identical on browsers that ignore the
 * CSS property, and `scroll-padding-top` still offsets the landing position
 * below the fixed header.
 *
 * Bound once on the document rather than per-anchor, so anchors rendered later
 * (project cards, gallery, contact) are covered too.
 */

import { useEffect } from 'react';

export default function SmoothScroll() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const anchor = target && target.closest ? target.closest<HTMLAnchorElement>('a[href^="#"]') : null;
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;

      event.preventDefault();
      const destination = document.querySelector(href);
      if (destination) destination.scrollIntoView({ behavior: 'smooth' });
    };

    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  return null;
}
