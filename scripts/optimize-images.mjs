/**
 * Generate responsive WebP variants for the portfolio's photographic assets.
 *
 * WHY THIS EXISTS
 * Every project cover ships as a ~1672x941 PNG (~1.6 MB) but is only ever
 * painted into a 217-608 px slot. The originals are kept byte-for-byte and stay
 * the `<img src>` fallback; the variants below are what `srcset` actually
 * serves, so the browser downloads a file sized for the slot it is painting
 * into instead of a ~2.7x oversized master.
 *
 * This is a transfer-size optimisation, NOT a quality reduction:
 *   - `withoutEnlargement` means a variant is always a pure downscale of the
 *     master — no pixels are ever invented.
 *   - Widths are chosen so that even at 2x DPR the browser still has at least
 *     one device pixel per CSS pixel (cover max slot is 608 px, so 640w covers
 *     1x and 1280w covers 2x).
 *   - Two different encoders, because the two asset classes have opposite
 *     characteristics. Measured against a lossless Lanczos downscale of the
 *     master (see the PSNR check in the report):
 *
 *       UI screenshots (covers) — hard edges and 8 px text. Lossy WebP rings
 *       badly on these: even q100 leaves maxDev 118/255 and ~31 dB PSNR, which
 *       is visible as haloing around glyphs. `nearLossless` q60 gives 50 dB /
 *       maxDev 2 for roughly half the bytes of true lossless — i.e. visually
 *       identical, still ~9x smaller than the 1672 px PNG master.
 *
 *       Photographic portrait — lossy WebP is designed for exactly this: q92
 *       measures 43.6 dB PSNR / maxDev 14, well past the ~40 dB point where a
 *       photo is indistinguishable, at a ninth of near-lossless' bytes.
 *
 * Run after adding or replacing any cover image:
 *   npm run optimize-images          # skips variants that are already current
 *   npm run optimize-images -- --force
 *
 * Reads the built site (out/index.html), so run `npm run next:build` first.
 * If a variant is missing the page still renders: the master PNG stays as the
 * cover's `src`, so a browser without srcset — or one whose variant request
 * fails — still gets the original.
 */
import { readFileSync, writeFileSync, statSync, existsSync, rmSync } from 'fs';
import { join, dirname, basename, extname } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Every asset below is served out of public/ (the Next.js static directory).
const publicDir = join(root, 'public');
const force = process.argv.includes('--force');

// Cover sources are read out of the projects component so the project keeps
// exactly one list of project images.
const projectsSrc = readFileSync(join(root, 'components', 'ProjectsSection.tsx'), 'utf8');
const covers = [...projectsSrc.matchAll(/image:\s*'([^']*images\/[^']+\.png)'/g)].map((m) => m[1]);
if (!covers.length) throw new Error('No cover images found in components/ProjectsSection.tsx');

// The single portrait is shared by the About and the Contact section.
const portraits = ['images/your-photo.png'];

// Max rendered width: cover 608 px, About circle 380 px, Contact circle 296 px.
const COVER_WIDTHS = [640, 1280];
const PORTRAIT_WIDTHS = [800, 1400];

/** Must stay identical to `slug()` in components/ProjectsSection.tsx — that is how srcset finds these. */
const slug = (file) =>
  basename(file, extname(file))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/** Screenshot encoder: near-lossless, because DCT ringing on glyph edges is visible. */
const SCREENSHOT = { nearLossless: true, quality: 60, effort: 6 };
/** Photograph encoder: lossy is transparent above ~40 dB and far smaller. */
const PHOTO = { quality: 92, effort: 6, chromaSubsampling: '4:4:4' };

// Certificate gallery scans + the hero backdrop. These are referenced straight
// from the rendered page, so the list is taken from the built export rather
// than from any single component; a same-name `.webp` sibling is written next
// to each PNG and wired up as a <picture> source (the PNG stays the fallback).
const outHtml = join(root, 'out', 'index.html');
if (!existsSync(outHtml)) throw new Error('out/index.html not found — run `npm run next:build` first.');
// Attribute values are HTML-escaped in the export, so `&` comes back as `&amp;`.
const htmlSrc = readFileSync(outHtml, 'utf8').replace(/&amp;/g, '&');
/** '/images/x.png' -> 'images/x.png', so every path below has one shape. */
const rel = (p) => p.replace(/^\/+/, '');

const inlinePngs = [
  ...new Set([...htmlSrc.matchAll(/<img[^>]+src="(\/images\/[^"]+\.png)"/g)].map((m) => rel(m[1])))
].filter((f) => !covers.includes(f) && !portraits.includes(f));

const INLINE_MAX = 1600; // widest a certificate is ever painted (lightbox zoom)
/** Certificate scans: encode both ways and keep whichever comes out smaller. */
const CERT_ENCODERS = [
  { nearLossless: true, quality: 60, effort: 6 },
  { quality: 90, effort: 6 }
];
/** The backdrop is a smooth gradient: lossy is transparent here and much smaller. */
const BACKDROP_ENCODERS = [{ quality: 90, effort: 6 }];

// Footer / social / contact icons. These are ~1254 px masters painted into a
// 26-38 px slot (48 px box, 1.1x on hover), so 256 px still oversamples a 3x
// display by better than 2x — the resize is invisible, the transfer is not.
// Near-lossless because the artwork is a soft alpha glow, where lossy DCT
// ringing shows up as blotches around the halo.
const ICON_MAX = 256;
const ICON_ENCODERS = [{ nearLossless: true, quality: 60, effort: 6 }];

// Large icon PNGs referenced straight from the rendered page.
const iconPngs = [
  ...new Set(
    [...htmlSrc.matchAll(/<img[^>]+src="(\/icons\/skills\/[^"]+\.png)"/g)].map((m) => rel(m[1]))
  )
];

let written = 0;
let skipped = 0;
const totals = { source: 0, smallest: 0 };
const inlineTotals = { source: 0, out: 0 };
const iconTotals = { source: 0, out: 0 };

async function build(rel, widths, encode) {
  const src = join(publicDir, rel);
  if (!existsSync(src)) {
    console.log(`  ! MISSING  ${rel}`);
    return;
  }
  const stat = statSync(src);
  const meta = await sharp(src).metadata();
  const base = slug(rel);
  const sizes = [];

  for (const w of widths) {
    const out = join(dirname(src), `${base}-${w}.webp`);
    let size;
    if (!force && existsSync(out) && statSync(out).mtimeMs >= stat.mtimeMs) {
      size = statSync(out).size;
      skipped++;
    } else {
      const info = await sharp(src)
        .resize({ width: w, withoutEnlargement: true, fit: 'inside' })
        .webp(encode)
        .toFile(out);
      size = info.size;
      written++;
    }
    sizes.push({ w, kb: score(size / 1024) });
  }

  totals.source += stat.size;
  totals.smallest += sizes[0].kb * 1024;

  console.log(
    `  ${basename(rel)}  ${score(stat.size / 1024)} KB (${meta.width}x${meta.height})` +
      sizes.map((s) => `\n      ${String(s.w).padStart(4)}w  ${String(s.kb).padStart(4)} KB`).join('')
  );
}

function score(n) {
  return Math.round(n).toString();
}

/** Write a same-name `.webp` sibling for a single PNG referenced from the page. */
async function buildSibling(rel, encoders, maxWidth, totals) {
  const src = join(publicDir, rel);
  if (!existsSync(src)) {
    console.log(`  ! MISSING  ${rel}`);
    return;
  }
  const stat = statSync(src);
  const meta = await sharp(src).metadata();
  const out = src.replace(/\.png$/i, '.webp');
  const width = Math.min(maxWidth, meta.width || maxWidth);
  const pipeline = () => sharp(src).resize({ width, withoutEnlargement: true, fit: 'inside' });

  if (!force && existsSync(out) && statSync(out).mtimeMs >= stat.mtimeMs) {
    const size = statSync(out).size;
    totals.source += stat.size;
    totals.out += size;
    skipped++;
    console.log(`  ${basename(rel)}  ${score(size / 1024)} KB  (current)`);
    return;
  }

  // Encode with every candidate and keep the smallest buffer.
  let best = null;
  for (const enc of encoders) {
    const buf = await pipeline().webp(enc).toBuffer();
    if (!best || buf.length < best.length) best = buf;
  }

  totals.source += stat.size;
  // A WebP that is not smaller than the source PNG is a regression, not an
  // optimisation — drop it and let the plain PNG keep serving that asset.
  if (best.length < stat.size) {
    writeFileSync(out, best);
    totals.out += best.length;
    written++;
    console.log(`  ${basename(rel)}  ${score(stat.size / 1024)} KB -> ${score(best.length / 1024)} KB  (${width}px)`);
  } else {
    if (existsSync(out)) rmSync(out);
    totals.out += stat.size;
    console.log(`  ${basename(rel)}  ${score(stat.size / 1024)} KB  (PNG kept — WebP not smaller)`);
  }
}

console.log(`Covers (${covers.length}):`);
for (const c of covers) await build(c, COVER_WIDTHS, SCREENSHOT);
console.log('Portrait:');
for (const p of portraits) await build(p, PORTRAIT_WIDTHS, PHOTO);

console.log(`\nInline images (${inlinePngs.length}):`);
for (const f of inlinePngs) {
  await buildSibling(f, /(^|\/)(bg|bg-hero)\.png$/.test(f) ? BACKDROP_ENCODERS : CERT_ENCODERS, INLINE_MAX, inlineTotals);
}

console.log(`\nIcons (${iconPngs.length}):`);
for (const f of iconPngs) await buildSibling(f, ICON_ENCODERS, ICON_MAX, iconTotals);

const pct = (1 - totals.smallest / totals.source) * 100;
const inlinePct = inlineTotals.source ? (1 - inlineTotals.out / inlineTotals.source) * 100 : 0;
const iconPct = iconTotals.source ? (1 - iconTotals.out / iconTotals.source) * 100 : 0;
console.log(
  `\n${written} written, ${skipped} already current.\n` +
    `Narrow-slot payload: ${score(totals.source / 1048576)} MB of masters -> ` +
    `${score(totals.smallest / 1048576)} MB of 640w WebP (-${pct.toFixed(0)}%).\n` +
    `Inline payload: ${score(inlineTotals.source / 1048576)} MB of PNG -> ` +
    `${score(inlineTotals.out / 1048576)} MB of WebP (-${inlinePct.toFixed(0)}%).\n` +
    `Icon payload: ${score(iconTotals.source / 1048576)} MB of PNG -> ` +
    `${score(iconTotals.out / 1048576)} MB of WebP (-${iconPct.toFixed(0)}%).`
);
