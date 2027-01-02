'use client';

/**
 * TypingEffects — page-level port of the hero typing block in public/script.js.
 *
 * The hero slide-in itself is pure CSS (see HERO SLIDE INTRO in style.css); this
 * only starts the typed role once the loader hands the page over. preloader.js
 * dispatches 'preloader:done' after it has faded out, so the flip intro never
 * plays behind the loader. The 'load' timer is the original safety net for a
 * loader that never signals.
 *
 * The About role's typewriter is started by the encryption lock instead — see
 * components/EncryptionLock.tsx. Both share components/typing-effect.ts.
 */

import { useEffect } from 'react';
import { setupTypingEffect } from './typing-effect';

// The two roles the hero cycles through (the original `roles` array).
const HERO_ROLES = ['Full Stack Web Developer', 'Python Backend Developer'];

export default function TypingEffects() {
  useEffect(() => {
    let started = false;
    let stopTyping: (() => void) | null = null;
    let fallbackTimer = 0;

    const start = () => {
      if (started) return;
      started = true;
      stopTyping = setupTypingEffect('#home .animated-role', HERO_ROLES, 120, 80, 1500, 1300);
    };

    const onPreloaderDone = () => start();
    // Fallback if the loader never signals.
    const onLoad = () => {
      fallbackTimer = window.setTimeout(start, 12000);
    };

    document.addEventListener('preloader:done', onPreloaderDone);
    window.addEventListener('load', onLoad);

    return () => {
      document.removeEventListener('preloader:done', onPreloaderDone);
      window.removeEventListener('load', onLoad);
      window.clearTimeout(fallbackTimer);
      if (stopTyping) stopTyping();
    };
  }, []);

  return null;
}
