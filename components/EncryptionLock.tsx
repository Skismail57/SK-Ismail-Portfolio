'use client';

/**
 * EncryptionLock — port of the "Encryption Lock Logic" block in public/script.js.
 *
 * The About section opens locked: the SVG/WebGL shackle sits over a hidden
 * `#aboutContent`, and only a click reveals the text (and starts its typewriter).
 * There is no persistence, so every visit starts locked.
 *
 * The About background clip (`#aboutEncryption video.bg-defer-video`) is NOT
 * touched here: components/BackgroundVideos.tsx owns every deferred clip on the
 * page, so playing it from here as well would be a second owner for the same
 * video.
 */

import { useEffect } from 'react';
import { setupTypingEffect } from './typing-effect';

// The roles the About role cycles through (the original `aboutRoles` array).
const ABOUT_ROLES = ['Full Stack Web Developer', 'Python Backend Developer'];

export default function EncryptionLock() {
  useEffect(() => {
    const encryptionLock = document.getElementById('encryptionLock');
    const lockSvg = document.getElementById('lockSvg');
    const aboutContent = document.getElementById('aboutContent');
    const aboutEncryption = document.getElementById('aboutEncryption');

    // Always start with the locked state (no localStorage persistence), so the
    // lock is shown on every refresh — and so a dev double-mount starts clean.
    if (aboutContent) {
      aboutContent.classList.add('hidden');
      aboutContent.classList.remove('visible');
      // Ensure content is not taking space.
      aboutContent.style.display = 'none';
    }
    if (encryptionLock) {
      encryptionLock.classList.remove('unlocked');
      encryptionLock.style.display = 'flex';
    }
    if (lockSvg) lockSvg.classList.remove('unlocked');
    if (aboutEncryption) aboutEncryption.classList.remove('hidden');

    if (!encryptionLock || !lockSvg) return;

    let waitTimer = 0;
    let stopTyping: (() => void) | null = null;

    const onClick = () => {
      // Animate the SVG shackle (the fallback when WebGL is off). When the WebGL
      // lock is live, three-scenes.js exposes __lock3DUnlock(): it plays the real
      // 3D physics throw and returns how long to wait before revealing content.
      lockSvg.classList.add('unlocked');

      const unlock = (window as unknown as { __lock3DUnlock?: () => number }).__lock3DUnlock;
      const three3dDuration = typeof unlock === 'function' ? unlock() : 0;
      const wait = three3dDuration > 0 ? three3dDuration : 1000;

      waitTimer = window.setTimeout(() => {
        // Hide the lock and the encryption video.
        encryptionLock.classList.add('unlocked');
        encryptionLock.style.display = 'none';

        if (aboutEncryption) aboutEncryption.classList.add('hidden');

        // Show the About content.
        if (aboutContent) {
          aboutContent.style.display = 'block';
          // Force reflow.
          void aboutContent.offsetHeight;
          aboutContent.classList.remove('hidden');
          aboutContent.classList.add('visible');
          // Start the typing effect only after unlocking.
          stopTyping = setupTypingEffect('#about .animated-role', ABOUT_ROLES);
        }
      }, wait);
    };

    encryptionLock.addEventListener('click', onClick);

    return () => {
      encryptionLock.removeEventListener('click', onClick);
      window.clearTimeout(waitTimer);
      if (stopTyping) stopTyping();
    };
  }, []);

  return null;
}
