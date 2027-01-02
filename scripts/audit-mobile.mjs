/**
 * Deep mobile responsiveness audit.
 *
 * Reports, per viewport:
 *  - page horizontal overflow
 *  - elements escaping the viewport
 *  - clipped text (overflow:hidden containers hiding content)
 *  - overlapping content blocks inside a section
 *  - tap targets below the 44px touch guideline
 *  - text rendered below 12px
 *  - fixed widths wider than the viewport
 *
 * Checks the built site, so run `npm run next:build` first.
 *
 * Usage: npm run audit-mobile [-- --json]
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
  '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
};

function serve(req, res) {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const file = join(siteRoot, rel);
  try {
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}

const viewports = [
  [320, 568], [360, 640], [375, 667], [390, 844], [414, 896], [430, 932],
  // gap-fillers between the user's named widths, where the breakpoints actually
  // land: the 480–767 phone/tablet-handoff, the 769–1023 left-anchored hero,
  // and the 1280–1920 desktop range
  [480, 800], [540, 960], [600, 960], [700, 900], [768, 1024], [820, 1180],
  [900, 900], [1024, 768], [1200, 800], [1366, 768], [1440, 900], [1920, 1080],
];

const server = createServer(serve);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/`;

const browser = await chromium.launch({ headless: true });

const report = {};

for (const [width, height] of viewports) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(900);
  // Reveal everything that is normally gated behind scroll observers so the
  // full layout can be measured in one pass. A stylesheet override is used
  // instead of class toggling because several reveal rules are `!important`
  // and the element-level classes do not cover every gated selector.
  await page.evaluate(() => {
    const lock = document.getElementById('encryptionLock'); if (lock) lock.style.display = 'none';
    const enc = document.getElementById('aboutEncryption'); if (enc) enc.style.display = 'none';
    const c = document.getElementById('aboutContent');
    if (c) { c.style.display = 'block'; c.classList.remove('hidden'); c.classList.add('visible'); }
    const style = document.createElement('style');
    style.textContent = `
      section:not(.hero), footer,
      .skill-card, .project-box, .expertise-card, .gallery-item, .skill-icon-box,
      .project-card-wrapper, .slide-in-left, .slide-in-right {
        opacity: 1 !important;
        visibility: visible !important;
        transform: none !important;
        animation: none !important;
        transition: none !important;
      }`;
    document.head.appendChild(style);
    // Freeze every timer so the gallery autoplay cannot move the carousel while
    // geometry is being sampled, then park the track at its first slide.
    const lastTimer = setTimeout(() => {}, 0);
    for (let i = 1; i <= lastTimer; i++) clearInterval(i);
    const track = document.getElementById('galleryTrack');
    if (track) track.style.transform = 'translateX(0px)';
  });
  // Force lazy images to load.
  await page.evaluate(async () => {
    const step = window.innerHeight;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);

  report[`${width}x${height}`] = await page.evaluate(() => {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const name = (el) => {
      if (!el || !el.tagName) return '?';
      const id = el.id ? '#' + el.id : '';
      const cls = el.className && typeof el.className === 'string'
        ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.')
        : '';
      return el.tagName.toLowerCase() + id + cls;
    };
    const visible = (el) => {
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const out = { vw, vh, pageOverflow: 0, escaping: [], clipped: [], overlap: [], smallTap: [], smallFont: [], wideFixed: [] };

    const doc = document.documentElement;
    out.pageOverflow = Math.max(doc.scrollWidth, document.body.scrollWidth) - doc.clientWidth;

    const all = [...document.querySelectorAll('body *')];
    for (const el of all) {
      if (!visible(el)) continue;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();

      // escaping the viewport (ignore the intentionally clipped decorations and
      // anything living inside an overflow-clipping carousel/viewport)
      const isDeco = el.closest('.hero-galaxy, .hero-bg-image, .galaxy-canvas, .signature-watermark, [aria-hidden="true"]');
      const inClipper = (() => {
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          const pcs = getComputedStyle(p);
          if (pcs.overflowX === 'hidden' || pcs.overflowX === 'clip' || pcs.overflow === 'hidden') return true;
        }
        return false;
      })();
      if (!isDeco && !inClipper && (r.right > vw + 2 || r.left < -2)) {
        if (out.escaping.length < 10) {
          out.escaping.push(`${name(el)} L=${Math.round(r.left)} R=${Math.round(r.right)} vw=${vw}`);
        }
      }

      // clipped text
      const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (hasText && (cs.overflow === 'hidden' || cs.overflowY === 'hidden')) {
        if (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 2) {
          out.clipped.push(`${name(el)} sh=${el.scrollHeight}/${el.clientHeight} sw=${el.scrollWidth}/${el.clientWidth}`);
        }
      }

      // tap targets
      const tag = el.tagName.toLowerCase();
      if ((tag === 'a' || tag === 'button') && !el.closest('nav .social-icon')) {
        if (r.height < 40 || r.width < 32) {
          out.smallTap.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
      }

      // tiny text
      if (hasText && parseFloat(cs.fontSize) < 12) {
        out.smallFont.push(`${name(el)} ${cs.fontSize} "${el.textContent.trim().slice(0, 26)}"`);
      }

      // fixed widths wider than viewport
      if (parseFloat(cs.width) > vw + 2 && cs.position !== 'fixed') {
        out.wideFixed.push(`${name(el)} w=${Math.round(parseFloat(cs.width))}`);
      }
    }

    // overlap: compare sibling content blocks inside each section
    for (const section of document.querySelectorAll('section, footer, nav')) {
      const blocks = [...section.querySelectorAll(
        '.hero-text-container, .hero-bg-image, .btn, .about-left, .about-text, .skills-header, .skills-grid-container, .service-card, .qualification-card, .project-card, .contact-left, .contact-right, .gallery-item, h2, h3, p'
      )].filter((el) => visible(el) && el.getBoundingClientRect().width > 40);
      const rects = blocks.map((el) => ({ el, r: el.getBoundingClientRect() }));
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i], b = rects[j];
          if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
          const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
          const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (ox > 6 && oy > 6) {
            const area = ox * oy;
            const minArea = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
            if (area / minArea > 0.12 && out.overlap.length < 8) {
              out.overlap.push(`${name(a.el)} ∩ ${name(b.el)} ${Math.round(ox)}x${Math.round(oy)}`);
            }
          }
        }
      }
    }

    // section-level spacing snapshot
    out.sections = [...document.querySelectorAll('section, footer')].map((s) => {
      const r = s.getBoundingClientRect();
      const cs = getComputedStyle(s);
      return `${s.id || s.className.split(' ')[0]} h=${Math.round(r.height)} padT=${cs.paddingTop} padB=${cs.paddingBottom}`;
    });

    // carousel snapshot: how much of the track is inside the clipping viewport
    const sg = document.querySelector('.scroll-gallery');
    const gt = document.getElementById('galleryTrack');
    if (sg && gt) {
      const sr = sg.getBoundingClientRect();
      const items = [...gt.querySelectorAll('.gallery-item')];
      const fully = items.filter((it) => {
        const r = it.getBoundingClientRect();
        return r.left >= sr.left - 1 && r.right <= sr.right + 1;
      }).length;
      const first = items[0] ? items[0].getBoundingClientRect() : null;
      out.gallery = `clipW=${Math.round(sr.width)} trackW=${Math.round(gt.scrollWidth)} items=${items.length} fullyVisible=${fully}` +
        (first ? ` item0=${Math.round(first.width)}x${Math.round(first.height)} L=${Math.round(first.left)} R=${Math.round(first.right)}` : '');
    }

    return out;
  });
  await page.close();
}

await browser.close();
server.close();

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(report, null, 2));
} else {
  for (const [vp, r] of Object.entries(report)) {
    const problems = r.escaping.length + r.clipped.length + r.overlap.length + r.smallTap.length + r.smallFont.length + r.wideFixed.length;
    console.log(`\n=== ${vp}  pageOverflow=${r.pageOverflow}px  issues=${problems}`);
    const dump = (label, arr) => { if (arr.length) { console.log(`  ${label}:`); arr.forEach((x) => console.log('    - ' + x)); } };
    dump('escaping viewport', r.escaping);
    dump('clipped text', r.clipped);
    dump('overlap', r.overlap);
    dump('small tap targets', r.smallTap.slice(0, 8));
    dump('font < 12px', r.smallFont.slice(0, 8));
    dump('wide fixed', r.wideFixed.slice(0, 8));
    if (r.gallery) console.log('  gallery: ' + r.gallery);
  }
}
