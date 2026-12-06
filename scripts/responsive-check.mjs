import { chromium } from 'playwright';
import { pathToFileURL } from 'url';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const indexUrl = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;

const viewports = [
  [320, 568], [360, 800], [393, 873], [390, 844], [430, 932], [844, 390],
  [600, 960], [768, 1024], [1024, 768],
  [1280, 720], [1366, 768], [1920, 1080], [2560, 1440],
];

const browser = await chromium.launch();
const page = await browser.newPage();

const issues = [];

for (const [width, height] of viewports) {
  await page.setViewportSize({ width, height });
  await page.goto(indexUrl, { waitUntil: 'networkidle', timeout: 60000 }).catch(() =>
    page.goto(indexUrl, { waitUntil: 'domcontentloaded', timeout: 60000 })
  );
  await page.waitForTimeout(800);

  const result = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflow = doc.scrollWidth - doc.clientWidth;
    const offenders = [];
    document.querySelectorAll('*').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) return;
      if (r.right > window.innerWidth + 2 || r.left < -2) {
        const tag = el.tagName.toLowerCase();
        const cls = el.className && typeof el.className === 'string' ? el.className.split(' ')[0] : '';
        offenders.push(`${tag}${cls ? '.' + cls : ''} right=${Math.round(r.right)} vw=${window.innerWidth}`);
      }
    });
    return { overflow, offenders: offenders.slice(0, 8) };
  });

  if (result.overflow > 1 || result.offenders.length) {
    issues.push({ width, height, ...result });
  }
}

await browser.close();

if (issues.length === 0) {
  console.log('OK: No horizontal overflow detected at any viewport.');
} else {
  console.log('ISSUES:');
  for (const i of issues) {
    console.log(`\n${i.width}x${i.height} scrollOverflow=${i.overflow}px`);
    i.offenders.forEach((o) => console.log('  -', o));
  }
  process.exitCode = 1;
}
