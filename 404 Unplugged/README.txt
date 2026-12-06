Unplugged404 - install
1. Copy the folder "unplugged/" (index.html, style.css, script.js) into your portfolio root.
   Optional: unplugged/fonts/Geist-Variable.woff2 and GeistMono-Variable.woff2 (not supplied; system fonts are used without them).
2. REPLACE your existing /sw.js with sw.js (it merges your old caching + the unplugged fallback). Do NOT add a second service worker.
3. Add the 404 handler (server-404-snippet.js, already applied in server.js) after all routes, before app.listen.
4. Deploy over HTTPS (or localhost), open the site once online, reload once. Test: DevTools > Network > Offline, then open /anything.
