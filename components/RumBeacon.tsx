'use client';

/**
 * RumBeacon — port of the inline "Core Web Vitals RUM beacon" script that used
 * to live in app/layout.tsx (index.html:1099-1153).
 *
 * Collects LCP/CLS/FCP/TTFB/load time and posts a single JSON payload to
 * `/api/rum` with `navigator.sendBeacon` — once, on `load` (or when the tab is
 * hidden, whichever comes first). Renders nothing of its own.
 */

import { useEffect } from 'react';

type NavigationTiming = {
  responseStart?: number;
  loadEventEnd?: number;
};

export default function RumBeacon() {
  useEffect(() => {
    if (!('performance' in window) || !navigator.sendBeacon) return;

    const nav: NavigationTiming = (performance.getEntriesByType('navigation')[0] as NavigationTiming) || {};
    const m: { lcp?: number; cls?: number; __sent?: boolean } = {};

    let lcpObserver: PerformanceObserver | null = null;
    try {
      /* Largest Contentful Paint — keep the latest candidate */
      lcpObserver = new PerformanceObserver((list) => {
        const es = list.getEntries();
        if (es.length) m.lcp = es[es.length - 1].startTime;
      });
      lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    } catch (e) {
      /* unsupported: ignore */
    }

    let clsObserver: PerformanceObserver | null = null;
    try {
      /* Cumulative Layout Shift */
      let cls = 0;
      clsObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((en) => {
          if (!(en as unknown as { hadRecentInput?: boolean }).hadRecentInput) {
            cls += (en as unknown as { value: number }).value;
          }
        });
        m.cls = cls;
      });
      clsObserver.observe({ type: 'layout-shift', buffered: true });
    } catch (e) {
      /* unsupported: ignore */
    }

    function device() {
      const w = window.innerWidth;
      return w < 768 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop';
    }
    function fcp() {
      const e = performance.getEntriesByName('first-contentful-paint')[0];
      return e ? e.startTime : 0;
    }

    const conn = (navigator as unknown as {
      connection?: { effectiveType?: string; type?: string };
    }).connection;

    function send() {
      if (m.__sent) return;
      m.__sent = true;
      const payload = {
        path: location.pathname,
        device: device(),
        connection: (conn && (conn.effectiveType || conn.type)) || '',
        ttfb: Math.round(nav.responseStart || 0),
        fcp: Math.round(fcp()),
        lcp: Math.round(m.lcp || 0),
        cls: m.cls != null ? Math.round(m.cls * 1000) / 1000 : 0,
        loadTime: Math.round(nav.loadEventEnd || performance.now()),
      };
      try {
        navigator.sendBeacon('/api/rum', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
      } catch (e) {
        /* sendBeacon may throw in privacy modes: ignore */
      }
    }

    let sendTimer = 0;
    const onLoad = () => {
      sendTimer = window.setTimeout(send, 0);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') send();
    };

    if (document.readyState === 'complete') sendTimer = window.setTimeout(send, 0);
    else window.addEventListener('load', onLoad);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearTimeout(sendTimer);
      window.removeEventListener('load', onLoad);
      document.removeEventListener('visibilitychange', onVisibility);
      if (lcpObserver) lcpObserver.disconnect();
      if (clsObserver) clsObserver.disconnect();
    };
  }, []);

  return null;
}
