/* Service worker for the portfolio (one worker per site: this file does both jobs).

   1. Faster repeat loads  - static assets are served from cache and refreshed in the background.
   2. Offline / server-down fallback
        - "/" and "/index.html" fall back to the last cached copy of the portfolio.
        - every other page falls back to the "unplugged" page (/unplugged/index.html), started
          in its OFFLINE variant. When the connection returns, that page reloads the page the
          visitor actually wanted.

   It never touches the API, the admin panel or cross-origin requests, and it never changes
   how redirects work (the original request is passed straight to fetch). */

const CACHE = 'sk-ismail-v2';                 // bump when the unplugged files change
const OFFLINE_URL = '/index.html';            // cached portfolio home (offline copy)

const UNPLUGGED_DIR = '/unplugged/';          // folder that holds index.html, style.css, script.js, fonts/
const UNPLUGGED_PAGE = UNPLUGGED_DIR + 'index.html';
const UNPLUGGED_REQUIRED = [UNPLUGGED_PAGE, UNPLUGGED_DIR + 'style.css', UNPLUGGED_DIR + 'script.js'];
const UNPLUGGED_OPTIONAL = [UNPLUGGED_DIR + 'fonts/Geist-Variable.woff2', UNPLUGGED_DIR + 'fonts/GeistMono-Variable.woff2'];

// Always hit the network: API, admin panel/login, Vite dev-server internals.
const NEVER_CACHE = /^\/(?:api\/|admin|admin-dashboard|@)/;
// Only these paths are stored as the offline copy of the portfolio.
const PORTFOLIO_PATHS = /^\/(?:index\.html)?$/;
// Proxy answers that mean "the real server is not reachable".
const SERVER_DOWN = [502, 503, 504];

self.addEventListener('install', function (event) {
  // Pre-cache the unplugged page so it can render with zero network. A missing file
  // (for example the optional fonts) never blocks the install.
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        UNPLUGGED_REQUIRED.concat(UNPLUGGED_OPTIONAL).map(function (url) {
          return fetch(url, { cache: 'reload', credentials: 'same-origin' })
            .then(function (res) { if (res && res.ok) return cache.put(url, res); })
            .catch(function () { /* ignore: will be fetched on first use */ });
        })
      );
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

/* The unplugged page, started in OFFLINE mode. A tiny script is injected at the top of <head>
   (before any other script runs). Only a few clean headers are set: copying the cached
   response's headers would keep a stale Content-Length / Content-Encoding for a body we
   just changed. */
function unpluggedOffline() {
  return caches.match(UNPLUGGED_PAGE).then(function (cached) {
    if (!cached) return Response.error();
    return cached.text().then(function (html) {
      const flag = '<script>window.__UNPLUGGED_START_OFFLINE=true;window.__UNPLUGGED_FROM_SW=true;' +
        'document.documentElement.setAttribute("data-net","offline");' +
        'document.title="Offline \\u00b7 Your connection came unplugged";<' + '/script>';
      const out = /<head[^>]*>/i.test(html)
        ? html.replace(/<head[^>]*>/i, function (m) { return m + flag; })
        : flag + html;
      return new Response(out, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Unplugged-Fallback': '1'
        }
      });
    });
  });
}

/* Offline answer for a page navigation. */
function offlineFallback(url) {
  if (PORTFOLIO_PATHS.test(url.pathname)) {
    return caches.match(OFFLINE_URL).then(function (cached) {
      return cached || unpluggedOffline();
    });
  }
  return unpluggedOffline();
}

self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER_CACHE.test(url.pathname)) return;

  // Page navigations: network first so the HTML is always current.
  // IMPORTANT: pass the original request untouched. Re-creating it with {redirect:'follow'}
  // makes the browser reject every redirected page (ERR_FAILED).
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.ok && PORTFOLIO_PATHS.test(url.pathname)) {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE).then(function (cache) { return cache.put(OFFLINE_URL, copy); })
            );
          }
          if (response && SERVER_DOWN.indexOf(response.status) !== -1) return offlineFallback(url);
          return response;
        })
        .catch(function () { return offlineFallback(url); })
    );
    return;
  }

  // Static assets: serve the cached copy immediately and refresh it in the background.
  // Asset URLs carry a ?v= cache-buster, so a new build produces new keys.
  event.respondWith(
    caches.match(request).then(function (cached) {
      const network = fetch(request)
        .then(function (response) {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            event.waitUntil(
              caches.open(CACHE).then(function (cache) { return cache.put(request, copy); })
            );
          }
          return response;
        })
        .catch(function () { return cached || Response.error(); });

      return cached || network;
    })
  );
});
