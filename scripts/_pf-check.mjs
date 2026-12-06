import { chromium } from 'playwright';

const base = process.env.PF_BASE || 'http://localhost:3000';
const browser = await chromium.launch({ headless: true });

async function audit(path) {
  const page = await browser.newPage();
  const msgs = [];
  const fails = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text());
  });
  page.on('pageerror', (e) => msgs.push('pageerror: ' + e.message + '\n' + (e.stack || '')));
  page.on('requestfailed', (r) => fails.push(r.url() + ' -> ' + (r.failure() && r.failure().errorText)));
  let status = 'n/a';
  try {
    const resp = await page.goto(base + path, { waitUntil: 'load', timeout: 60000 });
    status = resp.status();
    await page.waitForTimeout(3500);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(3500);
  } catch (e) {
    msgs.push('nav-error: ' + e.message);
  }
  const cards = await page.locator('#stack .card').count().catch(() => 0);
  const health = await page.evaluate(() => {
    const out = { dupIds: [], badAnchors: [], brokenImgs: [], noAlt: [] };
    const seen = new Map();
    document.querySelectorAll('[id]').forEach((el) => {
      seen.set(el.id, (seen.get(el.id) || 0) + 1);
    });
    seen.forEach((n, id) => { if (n > 1) out.dupIds.push(id + ' x' + n); });
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      const h = a.getAttribute('href');
      if (h === '#' || !document.getElementById(h.slice(1))) out.badAnchors.push(h);
    });
    document.querySelectorAll('img').forEach((img) => {
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) out.brokenImgs.push(img.getAttribute('src'));
      if (img.getAttribute('alt') === null) out.noAlt.push(img.getAttribute('src'));
    });
    return out;
  });
  console.log(`${path} status=${status}`);
  console.log(`  console: ${JSON.stringify(msgs)}`);
  console.log(`  failed : ${JSON.stringify(fails)}`);
  if (health.dupIds.length) console.log(`  dup ids: ${JSON.stringify(health.dupIds)}`);
  if (health.badAnchors.length) console.log(`  bad anchor targets: ${JSON.stringify([...new Set(health.badAnchors)])}`);
  if (health.brokenImgs.length) console.log(`  broken images: ${JSON.stringify([...new Set(health.brokenImgs)])}`);
  if (health.noAlt.length) console.log(`  img without alt: ${JSON.stringify([...new Set(health.noAlt)])}`);
  if (path === '/') console.log(`  #stack .card = ${cards}`);
  await page.close();
}

const pages = [
  '/',
  '/projects/upi-fraud-detection',
  '/projects/nextcart-ai-ecommerce-platform',
  '/forgot-password.html',
  '/forgot-password-success.html',
  '/otp-verification.html',
  '/admin-2fa.html',
  '/set-new-password.html',
  '/admin-dashboard.html',
  '/admin/login',
];

if (process.env.PF_ONLY !== '1') { for (const p of pages) await audit(p); }

async function interactions() {
  const page = await browser.newPage();
  const msgs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => msgs.push('pageerror: ' + e.message));
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);

  for (const sel of ['#about', '#skills', '#qualification', '#projects', '#gallery', '#contact']) {
    const el = page.locator(`a[href="${sel}"]`).first();
    if (await el.count()) {
      await el.click({ timeout: 5000 }).catch((e) => msgs.push('click ' + sel + ': ' + e.message));
      await page.waitForTimeout(400);
    } else msgs.push('missing nav link ' + sel);
  }

  const gi = page.locator('.gallery-item').first();
  if (await gi.count()) {
    const dbg = await page.evaluate(() => {
      const it = document.querySelector('.gallery-item');
      const lb = document.getElementById('lightbox');
      return {
        wiredCursor: it && it.style.cursor,
        hasImg: !!(it && it.querySelector('img')),
        hasName: !!(it && it.querySelector('.certificate-name')),
        lightboxExists: !!lb,
        lightboxDisplay: lb ? getComputedStyle(lb).display : null,
        lightboxPointerEvents: lb ? getComputedStyle(lb).pointerEvents : null,
        items: document.querySelectorAll('.gallery-item').length,
      };
    });
    console.log('  gallery debug = ' + JSON.stringify(dbg));
    await gi.dispatchEvent('click');
    await page.waitForTimeout(700);
    console.log('  lightbox opened   = ' + (await page.locator('#lightbox.active').count()));
    const counterBefore = await page.locator('#lightboxCounter').textContent();
    await page.locator('#lightboxNext').click({ timeout: 5000 }).catch((e) => msgs.push('next click: ' + e.message));
    await page.waitForTimeout(300);
    const counterAfter = await page.locator('#lightboxCounter').textContent();
    console.log(`  next: ${counterBefore} -> ${counterAfter}`);
    const ft = page.locator('#fullscreenToggle');
    if (await ft.count()) {
      await ft.click({ timeout: 5000 }).catch((e) => msgs.push('fullscreen click: ' + e.message));
      await page.waitForTimeout(300);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
    await page.locator('#lightboxClose').click({ timeout: 5000 }).catch((e) => msgs.push('close click: ' + e.message));
    await page.waitForTimeout(300);
    console.log('  lightbox after X  = ' + (await page.locator('#lightbox.active').count()));
  } else msgs.push('no .gallery-item');

  await page.close();
}

async function mobileMenu() {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const msgs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') msgs.push(m.type() + ': ' + m.text()); });
  page.on('pageerror', (e) => msgs.push('pageerror: ' + e.message));
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);

  const toggle = page.locator('#menuToggle').first();
  if (await toggle.count()) {
    await toggle.click({ timeout: 5000 }).catch((e) => msgs.push('menu toggle: ' + e.message));
    await page.waitForTimeout(400);
    console.log('  mobile menu open  = ' + (await page.locator('#nav-links.show').count()));
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    console.log('  mobile menu closed= ' + (await page.locator('#nav-links.show').count()));
  } else msgs.push('no #menuToggle');

  console.log('  MOBILE console=' + JSON.stringify(msgs));
  await page.close();
}

await interactions();
await mobileMenu();

async function filterTest() {
  const page = await browser.newPage();
  const msgs = [];
  page.on('pageerror', (e) => msgs.push('pageerror: ' + e.message));
  await page.goto(base + '/', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(3000);

  await page.locator('.category-btn[data-filter="achievement"]').click({ force: true });
  await page.waitForTimeout(500);
  const visible = await page.locator('.gallery-item:not(.hidden)').count();
  const info = await page.evaluate(() => {
    const it = document.querySelector('.gallery-item:not(.hidden)');
    return { name: it.querySelector('.certificate-name').textContent };
  });
  await page.locator('.gallery-item:not(.hidden)').first().dispatchEvent('click');
  await page.waitForTimeout(600);
  const shown = await page.locator('#lightboxTitle').textContent();
  const counter = await page.locator('#lightboxCounter').textContent();
  console.log(`  filter=achievement visible=${visible}`);
  console.log(`  clicked : ${info.name}`);
  console.log(`  shown   : ${shown}`);
  console.log(`  MATCH   : ${info.name === shown}  counter=${counter}`);
  console.log(`  console : ${JSON.stringify(msgs)}`);
  await page.close();
}

await filterTest();
await browser.close();
