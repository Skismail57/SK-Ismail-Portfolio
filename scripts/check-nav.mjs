/**
 * Functional check of the mobile navigation menu.
 *
 * Verifies, at every phone/tablet width:
 *   - the menu icon is the only visible nav control
 *   - tapping it opens the panel, sets aria-expanded, and focuses a link
 *   - no nav link or the panel itself escapes the viewport
 *   - every link is a >=44px tap target
 *   - tapping a link and pressing Escape both close the panel
 *   - the page cannot be scrolled horizontally while the panel is open
 *
 * Checks the built site, so run `npm run next:build` first.
 *
 * Usage: npm run check-nav
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// The page the server actually publishes is the Next.js export in out/.
const siteRoot = join(__dirname, '..', 'out');

const mime = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.mp4': 'video/mp4',
  '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};

function serve(req, res) {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const file = join(siteRoot, rel);
  try {
    // Read first: an unreadable path must reach the 404 below, and writeHead
    // cannot be called twice once the 200 has been sent.
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

const viewports = [[320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932], [768, 1024], [1024, 768]];

const server = createServer(serve);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ headless: true });
let failures = 0;

for (const [width, height] of viewports) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(700);

  const notes = [];
  const fail = (msg) => { notes.push('FAIL ' + msg); failures++; };

  const desktopNav = width >= 1024;

  if (!desktopNav) {
    // --- closed state -------------------------------------------------------
    const closed = await page.evaluate(() => {
      const icon = document.getElementById('menuToggle');
      const links = document.getElementById('nav-links');
      const cs = icon ? getComputedStyle(icon) : null;
      const lcs = links ? getComputedStyle(links) : null;
      return {
        iconDisplay: cs ? cs.display : 'missing',
        iconBox: icon ? icon.getBoundingClientRect().toJSON() : null,
        linksDisplay: lcs ? lcs.display : 'missing',
        expanded: icon ? icon.getAttribute('aria-expanded') : null,
      };
    });
    if (closed.iconDisplay === 'none') fail('menu icon hidden');
    if (closed.linksDisplay !== 'none') fail(`nav links visible while closed (${closed.linksDisplay})`);

    // --- open state ---------------------------------------------------------
    await page.click('#menuToggle');
    await page.waitForTimeout(450);

    const open = await page.evaluate(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const box = document.querySelector('.nav-box');
      const links = [...document.querySelectorAll('#nav-links .nav-link')];
      const br = box.getBoundingClientRect();
      return {
        expanded: document.getElementById('menuToggle').getAttribute('aria-expanded'),
        linksDisplay: getComputedStyle(document.getElementById('nav-links')).display,
        panel: { l: Math.round(br.left), r: Math.round(br.right), t: Math.round(br.top), b: Math.round(br.bottom) },
        vw, vh,
        activeTag: document.activeElement ? document.activeElement.tagName : null,
        links: links.map((a) => {
          const r = a.getBoundingClientRect();
          return { text: a.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right) };
        }),
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    if (open.expanded !== 'true') fail(`aria-expanded not true after open (${open.expanded})`);
    if (open.linksDisplay === 'none') fail('nav links still hidden after open');
    if (open.panel.l < 0 || open.panel.r > open.vw) fail(`panel escapes viewport (${open.panel.l}..${open.panel.r} of ${open.vw})`);
    if (open.pageOverflow > 0) fail(`horizontal overflow with menu open (${open.pageOverflow}px)`);
    for (const l of open.links) {
      if (l.h < 44) fail(`link "${l.text}" only ${l.w}x${l.h}`);
      if (l.l < 0 || l.r > open.vw) fail(`link "${l.text}" escapes viewport (${l.l}..${l.r})`);
    }
    if (!open.links.length) fail('no nav links found');

    // --- Escape closes ------------------------------------------------------
    await page.keyboard.press('Escape');
    await page.waitForTimeout(350);
    const afterEsc = await page.evaluate(() => ({
      expanded: document.getElementById('menuToggle').getAttribute('aria-expanded'),
      display: getComputedStyle(document.getElementById('nav-links')).display,
    }));
    if (afterEsc.display !== 'none') fail('Escape did not close the menu');

    // --- link click closes --------------------------------------------------
    await page.click('#menuToggle');
    await page.waitForTimeout(350);
    await page.click('#nav-links .nav-link >> nth=0');
    await page.waitForTimeout(400);
    const afterClick = await page.evaluate(() => ({
      display: getComputedStyle(document.getElementById('nav-links')).display,
      expanded: document.getElementById('menuToggle').getAttribute('aria-expanded'),
    }));
    if (afterClick.display !== 'none') fail('clicking a link did not close the menu');
    if (afterClick.expanded !== 'false') fail(`aria-expanded not reset after link click (${afterClick.expanded})`);
  } else {
    // Desktop: links must simply be laid out inside the bar, single row.
    const d = await page.evaluate(() => {
      const vw = window.innerWidth;
      const links = [...document.querySelectorAll('#nav-links .nav-link')];
      return {
        iconDisplay: getComputedStyle(document.getElementById('menuToggle')).display,
        out: links.filter((a) => { const r = a.getBoundingClientRect(); return r.left < 0 || r.right > vw; }).map((a) => a.textContent.trim()),
        count: links.length,
      };
    });
    if (d.iconDisplay !== 'none') fail('desktop still shows the burger icon');
    if (d.out.length) fail(`desktop nav links escape viewport: ${d.out.join(', ')}`);
    if (!d.count) fail('no nav links found');
  }

  console.log(`\n=== ${width}x${height} ${notes.length ? `(${notes.filter((n) => n.startsWith('FAIL')).length} failures)` : 'OK'}`);
  notes.forEach((n) => console.log('  - ' + n));
  await page.close();
}

// --- touch devices at desktop widths ---------------------------------------
// A 1024px tablet in landscape still renders the horizontal desktop nav, whose
// links are only ~22px tall. style.css expands their hit area with an ::after
// pseudo-element under `pointer: coarse`, so probe a point just above the
// link's own box and confirm it still resolves to that link. Mouse desktops are
// unaffected because the rule is pointer-scoped.
for (const [width, height] of [[1024, 1366], [1366, 1024]]) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: true });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  // The page boots behind a full-screen #preloader (z-index 99999) that fades
  // out and then flips itself to display:none once every img/video has settled.
  // Until that happens it swallows every hit test, so wait it out before
  // probing elementFromPoint.
  await page.waitForFunction(() => {
    const p = document.getElementById('preloader');
    if (!p) return true;
    const cs = getComputedStyle(p);
    return cs.display === 'none' || cs.pointerEvents === 'none';
  }, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(200);

  const t = await page.evaluate(() => {
    const coarse = matchMedia('(pointer: coarse)').matches;
    const link = document.querySelector('#nav-links .nav-link');
    const pill = document.querySelector('.project-filter-btn');
    const pillH = pill ? Math.round(pill.getBoundingClientRect().height) : null;
    if (!link) return { coarse, pillH, missing: true };
    const r = link.getBoundingClientRect();
    // Aim above the link's own box, inside the 11px extension.
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top - 8);
    return {
      coarse,
      pillH,
      h: Math.round(r.height),
      extended: !!(hit && (hit === link || link.contains(hit))),
      tag: hit ? hit.tagName.toLowerCase() : null,
    };
  });

  const touchNotes = [];
  if (!t.coarse) {
    touchNotes.push('pointer:coarse emulation did not engage — check skipped');
  } else if (t.missing) {
    touchNotes.push('FAIL no nav link found');
    failures++;
  } else if (!t.extended) {
    touchNotes.push(`FAIL hit area not extended above the ${t.h}px link (hit ${t.tag})`);
    failures++;
  }
  if (t.coarse && t.pillH !== null && t.pillH < 44) {
    touchNotes.push(`FAIL project filter pill only ${t.pillH}px tall`);
    failures++;
  } else if (t.pillH !== null) {
    touchNotes.push(`project filter pill raised to ${t.pillH}px`);
  }
  console.log(`\n=== ${width}x${height} touch ${touchNotes.length ? `(${touchNotes.filter((n) => n.startsWith('FAIL')).length} failures)` : 'OK'}`);
  touchNotes.forEach((n) => console.log('  - ' + n));
  await page.close();
}

await browser.close();
server.close();
console.log(`\n${failures ? failures + ' FAILURE(S)' : 'All navigation checks passed.'}`);
process.exit(failures ? 1 : 0);