'use client';

/**
 * ServiceWorkerRegistration — port of the inline service-worker registration
 * script that used to live in app/layout.tsx (production build only).
 *
 * Registers `/sw.js` on `load` and logs the outcome. Mounted only when
 * NODE_ENV is production, matching the original conditional. Renders nothing of
 * its own.
 */

import { useEffect } from 'react';

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const onLoad = () => {
      navigator.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then((registration) => {
          console.log('Service Worker registered with scope:', registration.scope);
        })
        .catch((error) => {
          console.log('Service Worker registration failed:', error);
        });
    };

    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);
  }, []);

  return null;
}
