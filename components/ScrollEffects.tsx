'use client';

/**
 * ScrollEffects — port of the "Optimized Unified Scroll Handler" block in
 * public/script.js, minus the navbar `.scrolled` toggle.
 *
 * The `scrolled` class has a single owner now: components/Navbar.tsx. The
 * original set it in two places (a "Header scrolled state" block at >20px and
 * this unified handler at >50px); both listeners wrote the same class and the
 * one that ran last won. Nothing about the look changes here — the handler's
 * remaining duties are the active-section highlight, the back-to-top arrow and
 * the scroll-progress ring.
 *
 * The section highlight skips About while its content is still locked, so the
 * nav does not claim the section before the visitor has opened it.
 */

import { useEffect } from 'react';

export default function ScrollEffects() {
  useEffect(() => {
    const progressBar = document.querySelector<SVGCircleElement>('.progress-bar');
    const scrollPercentage = document.querySelector<HTMLElement>('.scroll-percentage');
    const homeArrow = document.getElementById('homeArrow');
    const navLinks = Array.from(document.querySelectorAll<HTMLAnchorElement>('nav ul li a'));
    const sections = Array.from(document.querySelectorAll<HTMLElement>('section'));

    const CIRCUMFERENCE = 201.06; // 2 * PI * 32

    if (progressBar) {
      progressBar.style.strokeDasharray = `${CIRCUMFERENCE} ${CIRCUMFERENCE}`;
      progressBar.style.strokeDashoffset = String(CIRCUMFERENCE);
    }

    const setProgress = (percent: number) => {
      if (!progressBar) return;
      progressBar.style.strokeDashoffset = String(CIRCUMFERENCE - (percent / 100) * CIRCUMFERENCE);
      if (scrollPercentage) scrollPercentage.textContent = String(Math.round(percent));
    };

    const getAnyScrollY = () =>
      window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;

    let ticking = false;

    const update = () => {
      const scrollY = getAnyScrollY();
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight - windowHeight;
      const scrollPercent = docHeight > 0 ? (scrollY / docHeight) * 100 : 0;

      // 1. Active Section Highlight
      let current = '';
      sections.forEach((section) => {
        // Skip about section if it's locked (content hidden).
        if (section.id === 'about') {
          const aboutContent = document.getElementById('aboutContent');
          const encryptionLock = document.getElementById('encryptionLock');
          const lockSvg = document.getElementById('lockSvg');
          if (
            aboutContent &&
            aboutContent.classList.contains('hidden') &&
            encryptionLock && !encryptionLock.classList.contains('unlocked') &&
            lockSvg && !lockSvg.classList.contains('unlocked')
          ) {
            return;
          }
        }

        const sectionTop = section.offsetTop - 200;
        const sectionHeight = section.clientHeight;
        if (scrollY >= sectionTop && scrollY < sectionTop + sectionHeight) {
          current = section.id;
        }
      });

      navLinks.forEach((link) => {
        link.classList.toggle('active', link.getAttribute('href') === '#' + current);
      });

      // 2. Back-to-top arrow visibility
      if (homeArrow) homeArrow.classList.toggle('visible', scrollY > 300);

      // 3. Progress circle
      setProgress(scrollPercent);

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const onHomeArrowClick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
    if (homeArrow) homeArrow.addEventListener('click', onHomeArrowClick);

    update();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (homeArrow) homeArrow.removeEventListener('click', onHomeArrowClick);

      // Back to the shipped state, so a dev double-mount starts clean.
      if (progressBar) {
        progressBar.style.strokeDasharray = '';
        progressBar.style.strokeDashoffset = '';
      }
      if (scrollPercentage) scrollPercentage.textContent = '0';
      if (homeArrow) homeArrow.classList.remove('visible');
    };
  }, []);

  return null;
}
