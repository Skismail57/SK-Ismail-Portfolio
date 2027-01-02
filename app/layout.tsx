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
            still carries the old behaviour. The inline behaviour scripts that
            used to sit in this file are client components too (AboutReadMore.tsx,
            ProjectsChips.tsx, RumBeacon.tsx, ServiceWorkerRegistration.tsx), so
            their <Script> tags are gone. */}
        <Script id="script" src="/script.js?v=124" strategy="afterInteractive" />
        <Script id="galaxy-stars-script" src="/galaxy-stars.js?v=37" strategy="afterInteractive" />
        <Script id="three-d-effects" src="/three-d-effects.js?v=21" strategy="afterInteractive" />
        <Script id="three-scenes-idle-loader" strategy="afterInteractive">
          {THREE_SCENES_IDLE_LOADER}
        </Script>
        <Script id="preloader-script" src="/preloader.js?v=3" strategy="afterInteractive" />
      </body>
    </html>
  );
}
