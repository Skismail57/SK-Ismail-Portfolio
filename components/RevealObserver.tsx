'use client';

/**
 * RevealObserver — port of the "Reveal Animation (Single Observer)" block and
 * `initMain()` in public/script.js.
 *
 * Every `section`, `.skill-card` and `.gallery-item` fades in the first time it
 * crosses into view (`.revealed` + `.visible`, styled in style.css). A 3 s
 * safety net reveals anything the observer never saw, so content can never be
 * left hidden.
 *
 * The original also created a second observer on #about whose callback did
 * nothing but unobserve itself (its typing trigger was moved to the encryption
 * lock), so it is not carried over — it had no effect. #about is already
 * revealed by this observer like every other section.
 */

import { useEffect } from 'react';

export default function RevealObserver() {
  useEffect(() => {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          // A target taller than the viewport can never show 15% of itself at
          // once, so on a phone the tall sections (Projects is several screens
          // high) would never pass the threshold and would stay hidden until the
          // safety fallback fired. Require 15% only while 15% is actually
          // reachable, otherwise reveal as soon as a comfortable part of it is on
          // screen. Short targets are unaffected, so desktop timing is unchanged.
          const height = entry.boundingClientRect.height || 1;
          const needed = Math.min(0.15, (window.innerHeight * 0.6) / height);
          if (entry.intersectionRatio >= needed) {
            entry.target.classList.add('revealed', 'visible');
          }
        });
      },
      { threshold: [0, 0.05, 0.1, 0.15], rootMargin: '0px 0px -40px 0px' },
    );

    // The Tech-Stack icons are driven by their own staggered entrance
    // (components/TechStackSection.tsx), so they are not part of this set.
    const animatable = Array.from(
      document.querySelectorAll<HTMLElement>('section, .skill-card, .gallery-item'),
    );
    animatable.forEach((el) => revealObserver.observe(el));

    // Safety fallback for all reveals (especially for file:// protocol).
    const safetyTimer = window.setTimeout(() => {
      animatable.forEach((el) => {
        if (!el.classList.contains('revealed') && !el.classList.contains('visible')) {
          el.classList.add('revealed', 'visible');
        }
      });
    }, 3000);

    return () => {
      window.clearTimeout(safetyTimer);
      revealObserver.disconnect();
    };
  }, []);

  return null;
}
