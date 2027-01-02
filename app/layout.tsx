import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import Script from 'next/script';

// Order matters and mirrors index.html: the loader rules load first, then the
// main stylesheet, then the gallery stylesheet that layers on top of it.
import '../preloader.css';
import '../style.css';
import '../gallery.css';

// Mirrors the <title>/<meta> block that used to live in index.html:19-28,46-48.
export const metadata: Metadata = {
  title: 'S K Ismail | Full Stack Web Developer | Python Backend Developer',
  description:
    'Portfolio of S K Ismail, Full Stack Web Developer and Python Backend Developer specializing in Django, FastAPI, REST APIs and scalable web applications.',
  keywords: [
    'S K Ismail',
    'Full Stack Web Developer',
    'Python Backend Developer',
    'Django',
    'FastAPI',
    'REST API',
    'Portfolio',
  ],
  authors: [{ name: 'S K Ismail' }],
  openGraph: {
    title: 'S K Ismail | Full Stack Web Developer | Python Backend Developer',
    description:
      'Portfolio of S K Ismail, Full Stack Web Developer and Python Backend Developer specializing in Django, FastAPI, REST APIs and scalable web applications.',
    type: 'website',
  },
};

// index.html declared two viewport tags with different values; these are the
// union of both, so the notch/zoom behaviour is unchanged.
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#667eea',
};

const SERVICE_WORKER_REGISTRATION = `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js', { scope: '/' })
      .then(function (registration) {
        console.log('Service Worker registered with scope:', registration.scope);
      })
      .catch(function (error) {
        console.log('Service Worker registration failed:', error);
      });
  });
}
`;

// Verbatim port of the inline <script type="module"> at index.html:983-1001: the
// WebGL encryption-lock scene (three-scenes.js + ~2 MB of vendored Three.js) is
// imported once the browser is idle, and skipped entirely under reduced motion
// or when WebGL is unavailable. The dynamic import() works from a classic
// script, so no `type="module"` is required. Path rebased to root-absolute.
const THREE_SCENES_IDLE_LOADER = `
(function () {
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;
  try {
    var c = document.createElement('canvas');
    if (!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))) return;
  } catch (e) { return; }

  function load() { import('/three-scenes.js?v=4'); }
  if (window.requestIdleCallback) requestIdleCallback(load, { timeout: 2500 });
  else setTimeout(load, 1200);
})();
`;

// Verbatim port of index.html:1003-1031 — About Me "Read more" on phones.
const ABOUT_READ_MORE = `
(function () {
  function init() {
    var t = document.querySelector('.about-text');
    if (!t || t.getAttribute('data-rm')) return;
    var ps = t.querySelectorAll(':scope > p');
    if (ps.length < 2) return;
    var more = document.createElement('div');
    more.className = 'about-more';
    for (var i = 1; i < ps.length; i++) more.appendChild(ps[i]);
    ps[0].insertAdjacentElement('afterend', more);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'about-readmore';
    btn.textContent = 'Read more';
    btn.setAttribute('aria-expanded', 'false');
    more.insertAdjacentElement('afterend', btn);
    btn.addEventListener('click', function () {
      var open = t.classList.toggle('about-open');
      btn.textContent = open ? 'Show less' : 'Read more';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    t.setAttribute('data-rm', '1');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
`;

// Verbatim port of index.html:1032-1098 — projects "+N" tech chip and the
// sticky-stack height fit for phones/tablets.
const PROJECTS_CHIPS = `
(function () {
  var mq = window.matchMedia('(max-width: 1023px)');
  var stack = document.getElementById('stack');
  var sec = document.getElementById('projects');
  if (!stack || !sec) return;
  var MAX_CHIPS = 6;

  function addMore(chips) {
    if (chips.querySelector('.chip-more')) return;
    var n = chips.querySelectorAll('.chip').length;
    if (n <= MAX_CHIPS) return;
    var b = document.createElement('span');
    b.className = 'chip txt chip-more';
    b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0');
    b.setAttribute('aria-label', 'Show all technologies');
    b.textContent = '+' + (n - MAX_CHIPS);
    chips.appendChild(b);
  }
  function fit() {
    sec.style.removeProperty('--top0'); sec.style.removeProperty('--hh');
    sec.classList.remove('no-stick');
    if (!mq.matches) return;
    var tallest = 0;
    stack.querySelectorAll('.card').forEach(function (c) { tallest = Math.max(tallest, c.offsetHeight); });
    var MIN_TOP = 62, TOP = 72, HH = 34, AIR = 8;
    var maxTop = window.innerHeight - tallest - AIR;   /* lowest pin that keeps the buttons on screen */
    if (maxTop < MIN_TOP) { sec.classList.add('no-stick'); return; }
    var span = maxTop - TOP;
    if (span >= 3 * HH) return;                         /* roomy: default 72px + 34px steps */
    var top0 = Math.max(MIN_TOP, Math.min(TOP, maxTop - 3 * 12));
    sec.style.setProperty('--top0', top0 + 'px');
    sec.style.setProperty('--hh', Math.max(10, Math.floor((maxTop - top0) / 3)) + 'px');
  }
  function prepare() {
    stack.querySelectorAll('.chips').forEach(function (c) {
      if (mq.matches) addMore(c);
      else { var m = c.querySelector('.chip-more'); if (m) m.remove(); c.classList.remove('chips-expanded'); }
    });
    fit();
  }
  function toggleChips(more) {
    var chips = more.closest('.chips');
    var open = chips.classList.toggle('chips-expanded');
    var n = chips.querySelectorAll('.chip').length - 1;
    more.textContent = open ? '\\u2212' : '+' + (n - MAX_CHIPS);
    more.setAttribute('aria-label', open ? 'Show fewer technologies' : 'Show all technologies');
    fit();
  }
  stack.addEventListener('click', function (e) {
    var m = e.target.closest('.chip-more');
    if (m && mq.matches) toggleChips(m);
  });
  stack.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var m = e.target.closest('.chip-more');
    if (m && mq.matches) { e.preventDefault(); toggleChips(m); }
  });
  new MutationObserver(prepare).observe(stack, { childList: true });
  if (mq.addEventListener) mq.addEventListener('change', prepare);
  window.addEventListener('resize', function () { fit(); });
  window.addEventListener('load', prepare);
  prepare();
})();
`;

// Verbatim port of index.html:1099-1153 — Core Web Vitals RUM beacon to /api/rum.
const RUM_BEACON = `
(function () {
  if (!('performance' in window) || !navigator.sendBeacon) return;
  var nav = performance.getEntriesByType('navigation')[0] || {};
  var m = {};

  try {   /* Largest Contentful Paint — keep the latest candidate */
    new PerformanceObserver(function (list) {
      var es = list.getEntries();
      if (es.length) m.lcp = es[es.length - 1].startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  } catch (e) {}

  try {   /* Cumulative Layout Shift */
    var cls = 0;
    new PerformanceObserver(function (list) {
      list.getEntries().forEach(function (en) { if (!en.hadRecentInput) cls += en.value; });
      m.cls = cls;
    }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) {}

  function device() {
    var w = window.innerWidth;
    return w < 768 ? 'mobile' : (w < 1024 ? 'tablet' : 'desktop');
  }
  function fcp() {
    var e = performance.getEntriesByName('first-contentful-paint')[0];
    return e ? e.startTime : 0;
  }
  function send() {
    if (m.__sent) return;
    m.__sent = true;
    var payload = {
      path: location.pathname,
      device: device(),
      connection: (navigator.connection && (navigator.connection.effectiveType || navigator.connection.type)) || '',
      ttfb: Math.round(nav.responseStart || 0),
      fcp: Math.round(fcp()),
      lcp: Math.round(m.lcp || 0),
      cls: m.cls != null ? Math.round(m.cls * 1000) / 1000 : 0,
      loadTime: Math.round(nav.loadEventEnd || performance.now())
    };
    try {
      navigator.sendBeacon('/api/rum', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    } catch (e) {}
  }
  if (document.readyState === 'complete') setTimeout(send, 0);
  else window.addEventListener('load', function () { setTimeout(send, 0); });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') send();
  });
})();
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* The preloader's readout is set in Orbitron, which is not self-hosted. */}
        <link
          href="https://fonts.googleapis.com/css2?family=Orbitron:wght@400;500;900&display=swap"
          rel="stylesheet"
        />
        <link rel="preconnect" href="https://cdnjs.cloudflare.com" />
        {/* The two above-the-fold Poppins weights, preloaded so first paint has
            no font-swap delay (fonts themselves are self-hosted, see style.css). */}
        <link rel="preload" href="/fonts/poppins-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/poppins-600.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
        />
      </head>
      <body className="dark-mode">
        {/* Runs before the page paints so nothing is visible until the loader
            hands over. The 15s timeout is the safety net that keeps a broken
            loader script from leaving the site black. */}
        <Script id="preloader-lock" strategy="beforeInteractive">
          {`document.documentElement.classList.add('pl-lock');setTimeout(function(){document.documentElement.classList.remove('pl-lock')},15000)`}
        </Script>

        {/* Fixed galaxy star-field layer — the WebGL star sphere. The canvas and
            the script that drives it are the original pair, untouched: the script
            is loaded from /public as a plain file (not bundled) so React's
            StrictMode double-mount can never start a second render loop. */}
        <canvas id="galaxy-stars" className="galaxy-stars" aria-hidden="true" />

        {children}

        {/* The behaviour layer, loaded from /public in the same order as
            index.html:980-1002 so every effect, animation and interaction is
            byte-for-byte the original implementation. three-d-effects.js owns
            the 3D tilt/glow layer; preloader.js hands the page over last (its
            `preloader:done` event is what starts the hero typing); script.js has
            been fully ported and now holds no behaviour (kept as a tombstone).
            The projects renderer, the gallery, the tech-icon tooltips/entrance,
            the contact form, the Experience/Qualification glow + Lottie +
            stagger, the deferred background clips, the hero typewriter, the About
            encryption lock, in-page focus, the scroll-progress ring / back-to-top
            arrow / active-section highlight, the reveal animations and in-page
            smooth scrolling are client components (components/ProjectsSection.tsx,
            GallerySection.tsx, TechStackSection.tsx, ContactSection.tsx,
            GlowEffects.tsx, BackgroundVideos.tsx, TypingEffects.tsx,
            EncryptionLock.tsx, AnchorNavFocus.tsx, ScrollEffects.tsx,
            RevealObserver.tsx, SmoothScroll.tsx) and no longer need a /public
            script. The version bump forces clients past any cached script.js that
            still carries the old behaviour. */}
        <Script id="script" src="/script.js?v=124" strategy="afterInteractive" />
        <Script id="galaxy-stars-script" src="/galaxy-stars.js?v=37" strategy="afterInteractive" />
        <Script id="three-d-effects" src="/three-d-effects.js?v=18" strategy="afterInteractive" />
        <Script id="three-scenes-idle-loader" strategy="afterInteractive">
          {THREE_SCENES_IDLE_LOADER}
        </Script>
        <Script id="about-read-more" strategy="afterInteractive">
          {ABOUT_READ_MORE}
        </Script>
        <Script id="projects-chips" strategy="afterInteractive">
          {PROJECTS_CHIPS}
        </Script>
        <Script id="rum-beacon" strategy="afterInteractive">
          {RUM_BEACON}
        </Script>
        <Script id="preloader-script" src="/preloader.js?v=3" strategy="afterInteractive" />
        {process.env.NODE_ENV === 'production' ? (
          <Script id="service-worker" strategy="afterInteractive">
            {SERVICE_WORKER_REGISTRATION}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
