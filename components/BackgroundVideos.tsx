'use client';

/**
 * BackgroundVideos — page-level port of script.js's `lazyBackgroundVideos()`
 * and `heroVideoVisibility()`.
 *
 * Both behaviours are genuinely page-wide rather than section-owned: the deferred
 * clips are one per section (About, Technical Skills, Tech-Stack) and the hero
 * clip belongs to the hero. Rather than make five server components client-side
 * just to hold a ref, the two blocks live in this single null-rendering client
 * component mounted once from app/page.tsx. The DOM it drives is unchanged.
 *
 * Deferred clips (`.bg-defer-video`):
 *   the About (encryption), Technical Skills and Tech-Stack background videos are
 *   decorative, so instead of downloading them on every visit they are only
 *   fetched once their section approaches the viewport. Playback is tied to
 *   visibility — a clip that has scrolled out of view is paused, because a
 *   decoding video keeps a full-frame layer alive and is one of the most
 *   expensive things a phone can be asked to composit. On touch devices the
 *   decode is also held back until the scroll gesture has settled, so it can
 *   never compete with the compositor mid-swipe.
 *
 * Hero clip (`#home video.hero-galaxy`):
 *   blackhole.webm is a 4K clip, so it ships with preload="none" and no autoplay
 *   and is fetched and played only while the hero is on screen.
 */

import { useEffect } from 'react';

export default function BackgroundVideos() {
  useEffect(() => {
    /* ---- Deferred background clips ------------------------------------- */
    const videos = Array.from(document.querySelectorAll<HTMLVideoElement>('.bg-defer-video'));

    // Read once: `'IntersectionObserver' in window` would narrow `window` to
    // `never` in the negative branch, because the DOM lib declares it always.
    const hasIntersectionObserver = 'IntersectionObserver' in window;

    // Touch devices take the conservative path: their decode does not begin until
    // the scroll gesture has settled (see below).
    const coarse = !!window.matchMedia
      && window.matchMedia('(hover: none), (pointer: coarse)').matches;

    const activate = (video: HTMLVideoElement) => {
      if (video.dataset.bgActive === '1') return;
      video.dataset.bgActive = '1';
      video.preload = 'auto';
      try { video.load(); } catch { /* ignore */ }
    };

    const play = (video: HTMLVideoElement) => {
      activate(video);
      const played = video.play();
      if (played && played.catch) played.catch(() => { /* autoplay may be blocked */ });
    };

    let loader: IntersectionObserver | null = null;
    let bgObserver: IntersectionObserver | null = null;

    const pending = new Set<HTMLVideoElement>();
    let settleTimer = 0;

    const flushPending = () => {
      settleTimer = 0;
      pending.forEach(play);
      pending.clear();
    };

    const schedulePlay = (video: HTMLVideoElement) => {
      pending.add(video);
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(flushPending, 180);
    };

    const onScroll = () => {
      if (!pending.size) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(flushPending, 180);
    };

    if (videos.length) {
      if (!hasIntersectionObserver) {
        if (window.innerWidth >= 768) videos.forEach(play);
      } else {
        // 1. Fetch early: download the clip while its section is still about a
        //    screen away, so the bytes are ready before the visitor arrives.
        //    Desktops also start playing here — they have the headroom to decode
        //    during the scroll.
        loader = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const video = entry.target as HTMLVideoElement;
            activate(video);
            if (!coarse) play(video);
          });
        }, { rootMargin: '300px 0px' });

        // 2. Play/pause on visibility. On a phone the start of playback is held
        //    back until the finger has stopped moving: beginning a full-width
        //    decode in the middle of a swipe is what stalls the compositor and
        //    blanks mid-range Android to a black screen.
        bgObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            const video = entry.target as HTMLVideoElement;
            if (entry.isIntersecting) {
              // Desktops resume the moment the clip is back on screen; phones
              // wait for the scroll to settle first.
              if (coarse) schedulePlay(video);
              else play(video);
            } else {
              pending.delete(video);
              if (video.dataset.bgActive === '1' && !video.paused) video.pause();
            }
          });
        }, { threshold: 0.01 });

        if (coarse) window.addEventListener('scroll', onScroll, { passive: true });

        videos.forEach((video) => {
          loader?.observe(video);
          bgObserver?.observe(video);
        });
      }
    }

    /* ---- Hero clip ----------------------------------------------------- */
    const hero = document.getElementById('home');
    const heroVideo = hero ? hero.querySelector<HTMLVideoElement>('video.hero-galaxy') : null;
    let heroObserver: IntersectionObserver | null = null;

    if (hero && heroVideo) {
      // The markup ships with preload="none" and no autoplay, so this is what
      // starts the download and the first play.
      heroVideo.preload = 'auto';

      if (!hasIntersectionObserver) {
        const played = heroVideo.play();
        if (played && played.catch) played.catch(() => { /* autoplay may be blocked */ });
      } else {
        heroObserver = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const played = heroVideo.play();
              if (played && played.catch) played.catch(() => { /* autoplay may be blocked */ });
            } else if (!heroVideo.paused) {
              heroVideo.pause();
            }
          });
        }, { threshold: 0 });
        heroObserver.observe(hero);
      }
    }

    return () => {
      loader?.disconnect();
      bgObserver?.disconnect();
      heroObserver?.disconnect();
      window.clearTimeout(settleTimer);
      pending.clear();
      window.removeEventListener('scroll', onScroll);

      // Back to the shipped state, so a dev double-mount starts clean and a
      // paused-out clip cannot keep decoding after the tree goes away.
      videos.forEach((video) => {
        if (!video.paused) video.pause();
        delete video.dataset.bgActive;
      });
      if (heroVideo && !heroVideo.paused) heroVideo.pause();
    };
  }, []);

  return null;
}
