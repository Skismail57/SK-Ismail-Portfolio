'use client';

/**
 * GlowEffects — page-level port of three script.js blocks that all target only
 * the Experience and Qualification sections:
 *
 *   1. the pointer-tracked glow on every `.glow-card`,
 *   2. the isometric illustration in each `.q-lottie[data-lottie]`,
 *   3. the one-after-another reveal of each `.q-list` card column
 *      (staggerCardColumns).
 *
 * The glow is written to the custom properties style.css reads (--active /
 * --start, with --spread/--blur coming from CSS), and each section's isometric
 * illustration is the vendored bodymovin renderer fed by a global Lottie
 * document (assets/lottie/*.js) so nothing is fetched over XHR — both sections
 * therefore also work from file://.
 *
 * The markup stays in ExperienceSection.tsx / QualificationSection.tsx, so the
 * three behaviours live in this single null-rendering client component instead of
 * being duplicated across both sections.
 */

import { useEffect } from 'react';

/** `data-lottie` names the global that holds that section's animation. */
const LOTTIE_SOURCES: Record<string, string> = {
  study: 'STUDY_LOTTIE',
  experience: 'EXPERIENCE_LOTTIE',
};

/* The vendored canvas build first, then its two documents. `async = false` makes
   dynamically inserted scripts run in insertion order, so the library is always
   ready before the data files are read. A failed file still resolves, so one
   missing illustration can never wedge the other. */
const LOTTIE_ASSETS = [
  '/vendor/lottie.min.js',
  '/assets/lottie/study.js',
  '/assets/lottie/experience.js',
];

type LottieAnimation = { play: () => void; pause: () => void };

type LottieNode = HTMLDivElement & { lottieAnimation?: LottieAnimation };

/* Shared across mounts: the library and its two documents are global, so a dev
   double-mount must not inject — and re-run — them a second time. */
let lottieLoading: Promise<unknown> | null = null;

function loadLottie() {
  if (lottieLoading) return lottieLoading;
  lottieLoading = Promise.all(LOTTIE_ASSETS.map((src) => new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = resolve;
    s.onerror = resolve;
    document.head.appendChild(s);
  })));
  return lottieLoading;
}

export default function GlowEffects() {
  useEffect(() => {
    let cancelled = false;

    const reduce = !!window.matchMedia
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---- 1. Pointer-tracked glow cards --------------------------------- */
    const cards = Array.from(document.querySelectorAll<HTMLElement>('.glow-card'));
    let onPointerMove: ((event: PointerEvent) => void) | null = null;

    if (cards.length && !reduce) {
      // `proximity` is how far outside a card the pointer still lights it, and
      // `opacity` is the resting value — kept at the .glow-card default so the
      // border keeps its faint sheen when the pointer is elsewhere.
      const CONFIG = { proximity: 40, opacity: 0.15 };

      onPointerMove = (event: PointerEvent) => {
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const b = card.getBoundingClientRect();
          // Skip a card with a zero box so an unrendered section does not burn a
          // layout read per card per frame.
          if (!b.width && !b.height) continue;

          if (event.x > b.left - CONFIG.proximity
            && event.x < b.left + b.width + CONFIG.proximity
            && event.y > b.top - CONFIG.proximity
            && event.y < b.top + b.height + CONFIG.proximity) {
            card.style.setProperty('--active', '1');
          } else {
            card.style.setProperty('--active', String(CONFIG.opacity));
          }

          const cx = b.left + b.width * 0.5;
          const cy = b.top + b.height * 0.5;
          let angle = (Math.atan2(event.y - cy, event.x - cx) * 180) / Math.PI;
          if (angle < 0) angle += 360;
          card.style.setProperty('--start', String(angle + 90));
        }
      };

      document.body.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    /* ---- 2. Lottie illustrations ---------------------------------------
       The illustrations are drawn to a canvas rather than as SVG. The SVG
       renderer builds each one as a large DOM subtree (the Qualification one
       alone is well over a thousand nodes) and rewrites those nodes' attributes
       on every frame, which is enough to stall a phone. The canvas renderer
       paints the identical artwork into a single element at a fraction of the
       cost. Build each one the first time its section approaches the viewport,
       then keep it in sync with visibility. The library plus the two documents
       add up to ~830 KB, so none of it is part of the initial download. */
    const nodes = Array.from(document.querySelectorAll<LottieNode>('.q-lottie[data-lottie]'));
    const lottieObservers: IntersectionObserver[] = [];
    const lottieBuilt: LottieNode[] = [];

    nodes.forEach((node) => {
      if (node.dataset.lottieReady) return;

      const globalName = LOTTIE_SOURCES[node.getAttribute('data-lottie') || ''];
      if (!globalName) return;

      const build = () => {
        if (cancelled || node.dataset.lottieReady) return;
        const animationData = (window as unknown as Record<string, unknown>)[globalName];
        const lottie = (window as unknown as {
          lottie?: { loadAnimation: (opts: unknown) => LottieAnimation };
        }).lottie;
        if (!lottie || !animationData) return;
        node.dataset.lottieReady = '1';
        node.lottieAnimation = lottie.loadAnimation({
          container: node,
          renderer: 'canvas',
          loop: !reduce,
          // Reduced motion holds the first frame: the illustration stays as the
          // column's visual identity without the loop.
          autoplay: !reduce,
          animationData,
          rendererSettings: {
            preserveAspectRatio: 'xMidYMid meet',
          },
        });
        lottieBuilt.push(node);
      };

      const start = () => { loadLottie().then(build); };

      if (typeof IntersectionObserver === 'undefined') { start(); return; }

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            start();
            if (!reduce && node.lottieAnimation) node.lottieAnimation.play();
          } else if (!reduce && node.lottieAnimation) {
            node.lottieAnimation.pause();
          }
        });
      }, { rootMargin: '200px 0px' });

      observer.observe(node);
      lottieObservers.push(observer);
    });

    /* ---- 3. Staggered card reveal (Experience and Qualification) --------
       The right-hand card columns reveal one card after another as each column
       scrolls into view. The hidden state lives in style.css under `.q-stagger`,
       which is only added here — so with JavaScript off, or when the visitor
       asked for reduced motion, the cards simply render as normal. */
    const lists = Array.from(
      document.querySelectorAll<HTMLElement>('#experience .q-list, #qualification .q-list'),
    );

    const staggerObservers: IntersectionObserver[] = [];
    const sectionWatchers: MutationObserver[] = [];
    const staggered: HTMLElement[] = [];
    let staggerTimer = 0;

    if (lists.length && !reduce && typeof IntersectionObserver !== 'undefined') {
      const play = (list: HTMLElement) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            if (!cancelled) list.classList.add('q-stagger-in');
          });
        });
      };

      // The cards live inside a section that starts out `visibility: hidden` (the
      // section-level reveal in style.css). If the column animated before that
      // reveal landed, the whole one-after-another entrance would play behind an
      // invisible container and the visitor would only ever see the cards already
      // in place. So the stagger is held back until the section is actually shown.
      const whenSectionShown = (list: HTMLElement, run: () => void) => {
        const section = list.closest('section');
        if (!section) { run(); return; }
        const shown = () => section.classList.contains('revealed')
          || section.classList.contains('visible');
        if (shown()) { run(); return; }
        const watcher = new MutationObserver(() => {
          if (shown()) { watcher.disconnect(); run(); }
        });
        watcher.observe(section, { attributes: true, attributeFilter: ['class'] });
        sectionWatchers.push(watcher);
      };

      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          const list = entry.target as HTMLElement;
          whenSectionShown(list, () => play(list));
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -60px 0px' });

      lists.forEach((list) => {
        list.classList.add('q-stagger');
        observer.observe(list);
        staggered.push(list);
      });
      staggerObservers.push(observer);

      // Safety net: if the observer never fires (file:// quirks), reveal any
      // column that is actually on screen so the cards can never stay hidden.
      staggerTimer = window.setTimeout(() => {
        lists.forEach((list) => {
          if (list.classList.contains('q-stagger-in')) return;
          const rect = list.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            whenSectionShown(list, () => play(list));
          }
        });
      }, 3000);
    }

    return () => {
      cancelled = true;

      if (onPointerMove) document.body.removeEventListener('pointermove', onPointerMove);
      cards.forEach((card) => {
        card.style.removeProperty('--active');
        card.style.removeProperty('--start');
      });

      lottieObservers.forEach((observer) => observer.disconnect());
      lottieBuilt.forEach((node) => node.lottieAnimation?.pause());

      staggerObservers.forEach((observer) => observer.disconnect());
      sectionWatchers.forEach((watcher) => watcher.disconnect());
      window.clearTimeout(staggerTimer);
      staggered.forEach((list) => list.classList.remove('q-stagger', 'q-stagger-in'));
    };
  }, []);

  return null;
}
