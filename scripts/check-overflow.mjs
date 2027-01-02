import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// The portfolio is the Next.js export in out/, so run `npm run next:build`
// first. The repository root is kept as a fallback so the standalone pages
// that are not part of the export can still be checked.
const roots = [join(__dirname, '..', 'out'), join(__dirname, '..')];

// Target page is the first CLI argument, e.g.
//   npm run check-overflow                              # the portfolio
//   npm run check-overflow -- "/Animated Login Lamp/index.html"
const target = process.argv[2] || '/';

const mime = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.webm': 'video/webm',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function serve(req, res) {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  for (const root of roots) {
    const path = join(root, rel);
    try {
      const data = readFileSync(path);
      res.writeHead(200, { 'Content-Type': mime[extname(path)] || 'application/octet-stream' });
      res.end(data);
      return;
    } catch {
      // Not in this root — try the next one.
    }
  }
  res.writeHead(404);
  res.end('Not found');
}

// Required responsive test matrix (portrait + landscape + large desktop).
const viewports = [
  [320, 568],
  [360, 640],
  [375, 667],
  [390, 844],
  [414, 896],
  [480, 800],
  [768, 1024],
  [820, 1180],
  [1024, 768],
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [844, 390],
  [667, 375],
];

const server = createServer(serve);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const url = `http://127.0.0.1:${port}${target}`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const issues = [];

for (const [width, height] of viewports) {
  await page.setViewportSize({ width, height });
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(600);
  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const scrollW = Math.max(doc.scrollWidth, document.body.scrollWidth);
    const clientW = doc.clientWidth;
    const offenders = [];
    document.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (r.right > window.innerWidth + 2 || r.left < -2) {
        const tag = el.tagName.toLowerCase();
        const cls =
          el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/)[0] : '';
        offenders.push(`${tag}${cls} left=${Math.round(r.left)} right=${Math.round(r.right)}`);
      }
    });
    return { scrollW, clientW, diff: scrollW - clientW, offenders: offenders.slice(0, 6) };
  });
  // Only a real, scrollable overflow is a failure. Decorative elements that
  // stick out of a clipped container (e.g. the lamp's light beam) are expected
  // and reported as context only when the page itself can actually scroll.
  if (result.diff > 2) {
    issues.push({ width, height, ...result });
  }
}

await browser.close();
server.close();

const label = target === '/' ? 'portfolio' : target;

if (issues.length) {
  console.error(`Horizontal overflow on ${label}:`);
  for (const i of issues) {
    console.error(`  ${i.width}x${i.height}: scrollWidth=${i.scrollW} clientWidth=${i.clientW} (+${i.diff}px)`);
    i.offenders.forEach((o) => console.error(`      - ${o}`));
  }
  process.exit(1);
}
console.log(`OK: no horizontal overflow on ${label} at ${viewports.length} viewports.`);
