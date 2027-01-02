/**
 * Detailed per-section geometry dump at a given width.
 * Checks the built site, so run `npm run next:build` first.
 *
 * Usage: npm run audit-detail [-- 390 844]
 */
import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { join, extname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// The page the server actually publishes is the Next.js export in out/.
const siteRoot = join(__dirname, '..', 'out');
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webm': 'video/webm', '.mp4': 'video/mp4', '.pdf': 'application/pdf', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };
function serve(req, res) {
  const p = decodeURIComponent(req.url.split('?')[0]);
  const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
  try { const d = readFileSync(join(siteRoot, rel)); res.writeHead(200, { 'Content-Type': mime[extname(join(siteRoot, rel))] || 'application/octet-stream' }); res.end(d); }
  catch { res.writeHead(404); res.end('nf'); }
}

const W = parseInt(process.argv[2] || '390', 10);
const H = parseInt(process.argv[3] || '844', 10);

const server = createServer(serve);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: W, height: H } });
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(1200);
await page.evaluate(() => {
  const lock = document.getElementById('encryptionLock'); if (lock) lock.style.display = 'none';
  const enc = document.getElementById('aboutEncryption'); if (enc) enc.style.display = 'none';
  const c = document.getElementById('aboutContent');
  if (c) { c.style.display = 'block'; c.classList.remove('hidden'); c.classList.add('visible'); }
});
await page.waitForTimeout(600);

const dump = await page.evaluate(() => {
  const fmt = (n) => Math.round(n);
  const lines = [];
  const describe = (el, depth) => {
    const cs = getComputedStyle(el);
    const id0 = el.id ? '#' + el.id : '';
    const cls0 = typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '';
    if (cs.display === 'none' || cs.visibility === 'hidden') {
      lines.push(`${'  '.repeat(depth)}${el.tagName.toLowerCase()}${id0}${cls0} [display=${cs.display} visibility=${cs.visibility}]`);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) {
      lines.push(`${'  '.repeat(depth)}${el.tagName.toLowerCase()}${id0}${cls0} [zero-size]`);
      return;
    }
    const id = el.id ? '#' + el.id : '';
    const cls = typeof el.className === 'string' && el.className.trim()
      ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
    const txt = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').slice(0, 34);
    const pad = `${cs.paddingTop}/${cs.paddingRight}/${cs.paddingBottom}/${cs.paddingLeft}`;
    const mar = `${cs.marginTop}/${cs.marginRight}/${cs.marginBottom}/${cs.marginLeft}`;
    lines.push(
      `${'  '.repeat(depth)}${el.tagName.toLowerCase()}${id}${cls} ` +
      `xy=${fmt(r.left)},${fmt(r.top)} wh=${fmt(r.width)}x${fmt(r.height)} ` +
      `fs=${cs.fontSize} lh=${cs.lineHeight} disp=${cs.display} pos=${cs.position} ` +
      `pad=${pad} mar=${mar}${txt ? ` txt="${txt}"` : ''}`
    );
    const kids = [...el.children];
    if (depth < 4) kids.forEach((k) => describe(k, depth + 1));
  };

  document.querySelectorAll('section, footer, nav.navbar').forEach((s) => {
    const r = s.getBoundingClientRect();
    lines.push(`\n##### ${s.id || s.className} y=${fmt(r.top)} h=${fmt(r.height)} w=${fmt(r.width)} #####`);
    [...s.children].forEach((k) => describe(k, 1));
  });
  return lines.join('\n');
});

console.log(`===== VIEWPORT ${W}x${H} =====`);
console.log(dump);
await browser.close();
server.close();
