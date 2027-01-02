'use client';

/**
 * Gallery3DEffects — port of the Gallery group in public/three-d-effects.js:
 * `galleryCoverflow`, `buildGalleryItem`, `teardownGalleryItem` and
 * `initGallery3D`.
 *
 * The coverflow wraps every `.gallery-item` in a flip frame with a mirrored
 * reflection band, then keeps a rAF loop running while the gallery is on screen
 * that writes the card transform as the `--cf-*` custom properties (style.css
 * turns them into the real transform, so the `!important` reveal rules keep
 * winning the cascade).
 *
 * Every angle and timing matches the original, including the parts that only
 * show up once the carousel moves: the loop keys off the track's horizontal
 * position, so the prev/next buttons, the dots, autoplay, arrow keys, the
 * desktop drag-scroll and the touch swipe all re-run the same pass, and a
 * filtered or searched-out card (offsetWidth 0) simply drops its `is-center`
 * instead of being measured.
 *
 * Gating is unchanged: the whole component is a no-op under
 * `prefers-reduced-motion: reduce`, and the coverflow is built on touch devices
 * too — CSS picks which layout applies. Renders nothing of its own.
 */

import { useEffect } from 'react';

/* The coverflow is built on phones and tablets too, not just desktop.
   CSS picks the layout: the desktop block in style.css is gated to
   (hover:hover) and (pointer:fine) and (min-width:1024px), and the phone/
   tablet block appended to gallery.css is gated to (max-width:1023px),
   (hover:none). Those two media queries cover every real device, so
   `.cf-ready` can be built unconditionally and exactly one block styles it
   at a time. */
function galleryCoverflow() {
  return true;
}

function buildGalleryItem(item: HTMLElement) {
  if (item.dataset.cfBuilt === '1') return;

  const img = item.querySelector('img');
  if (!img) return;
  let selectedSrc = img.currentSrc || img.src;
  const picture = img.closest('picture');
  const webpSource = picture
    ? picture.querySelector<HTMLSourceElement>('source[type="image/webp"]')
    : null;
  let webpSupported = false;
  if (webpSource && webpSource.getAttribute('srcset')) {
    try {
      webpSupported =
        document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp') === 0;
    } catch {
      webpSupported = false;
    }
  }
  if (webpSupported) {
    selectedSrc = webpSource!.getAttribute('srcset')!.trim().split(/\s+/)[0];
    selectedSrc = new URL(selectedSrc, document.baseURI).href;
  }
  if (selectedSrc && img.src !== selectedSrc) img.src = selectedSrc;

  const nameEl = item.querySelector<HTMLElement>('.certificate-name');
  const name = nameEl ? nameEl.textContent!.trim() : '';
  const achievement = item.dataset.category === 'achievement';

  const flip = document.createElement('div');
  flip.className = 'gallery-flip';

  const front = document.createElement('div');
  front.className = 'gallery-face gallery-face--front';
  front.appendChild(img); // the real image moves into the front face

  const back = document.createElement('div');
  back.className = 'gallery-face gallery-face--back';

  const chip = document.createElement('span');
  chip.className = 'gallery-back-chip';
  chip.textContent = achievement ? 'Achievement' : 'Course';

  const icon = document.createElement('i');
  icon.className = 'gallery-back-icon fas ' + (achievement ? 'fa-trophy' : 'fa-certificate');
  icon.setAttribute('aria-hidden', 'true');

  const backName = document.createElement('p');
  backName.className = 'gallery-back-name';
  backName.textContent = name;

  const hint = document.createElement('span');
  hint.className = 'gallery-back-hint';
  hint.textContent = 'Click to view';

  back.appendChild(chip);
  back.appendChild(icon);
  back.appendChild(backName);
  back.appendChild(hint);

  flip.appendChild(front);
  flip.appendChild(back);

  // A duplicated, vertically mirrored copy for the reflection band.
  const reflection = document.createElement('div');
  reflection.className = 'gallery-reflection';
  reflection.setAttribute('aria-hidden', 'true');

  const mirror = document.createElement('img');
  mirror.src = selectedSrc || img.getAttribute('src') || '';
  mirror.alt = '';
  mirror.loading = 'lazy';
  mirror.decoding = 'async';
  reflection.appendChild(mirror);

  if (nameEl) {
    item.insertBefore(flip, nameEl);
    item.insertBefore(reflection, nameEl);
  } else {
    item.appendChild(flip);
    item.appendChild(reflection);
  }

  item.dataset.cfBuilt = '1';
  item.classList.add('cf-ready');
}

function teardownGalleryItem(item: HTMLElement) {
  if (item.dataset.cfBuilt !== '1') return;

  const nameEl = item.querySelector<HTMLElement>('.certificate-name');
  const flip = item.querySelector('.gallery-flip');
  const reflection = item.querySelector('.gallery-reflection');

  if (flip) {
    const img = flip.querySelector('img');
    if (img) {
      if (nameEl) item.insertBefore(img, nameEl);
      else item.appendChild(img);
    }
    item.removeChild(flip);
  }
  if (reflection) item.removeChild(reflection);

  item.classList.remove('cf-ready', 'is-center');

  const props = ['--cf-tx', '--cf-tz', '--cf-ry', '--cf-sc', '--cf-op', '--cf-px'];
  for (let i = 0; i < props.length; i++) item.style.removeProperty(props[i]);

  delete item.dataset.cfBuilt;
}

export default function Gallery3DEffects() {
  useEffect(() => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Reduced motion: leave the DOM untouched so the flat gallery renders as-is.
    if (reduce) return;

    const section = document.getElementById('gallery');
    const scroll = document.getElementById('scrollGallery');
    const track = document.getElementById('galleryTrack');
    if (!section || !scroll || !track) return;

    const items = Array.from(track.querySelectorAll<HTMLElement>('.gallery-item'));
    if (!items.length) return;

    let rafId = 0;
    let inView = false;
    let built = false;
    // Last measured horizontal position of the track. The coverflow layout
    // depends only on that value, so the per-card pass below is skipped on every
    // frame where it has not moved (a vertical page scroll, for instance).
    let lastLeft: number | null = null;

    // Reads use offsetLeft/offsetWidth (layout metrics) rather than
    // getBoundingClientRect, because our own transform would otherwise
    // feed back into the measurement and make the cards oscillate.
    function update(): boolean {
      const trackRect = track!.getBoundingClientRect();
      const trackOffsetLeft = track!.offsetLeft;
      const scrollRect = scroll!.getBoundingClientRect();
      if (!scrollRect.width) return false;

      const cx = scrollRect.left + scrollRect.width / 2;

      const n = items.length;
      const widths: number[] = new Array(n);
      const lefts: number[] = new Array(n);
      let unit = 0;

      for (let i = 0; i < n; i++) {
        widths[i] = items[i].offsetWidth;
        lefts[i] = trackRect.left + (items[i].offsetLeft - trackOffsetLeft);
        if (!unit && widths[i]) unit = widths[i];
      }
      // No card could be measured yet (the section has not been laid out), so
      // this pass would write nothing. Report failure so the caller retries on
      // the next frame rather than latching a stale "nothing changed".
      if (!unit) return false;

      for (let j = 0; j < n; j++) {
        const el = items[j];
        const w = widths[j];

        if (!w) {
          if (el.classList.contains('is-center')) el.classList.remove('is-center');
          continue;
        }

        let d = (lefts[j] + w / 2 - cx) / unit;
        if (d > 2.6) d = 2.6;
        else if (d < -2.6) d = -2.6;

        const ad = d < 0 ? -d : d;
        const depth = ad > 2 ? 2 : ad;

        // Parallax travel stays under the image's own 15px margin, so no
        // part of the certificate is ever clipped by the flip frame.
        let px = -d * 8;
        if (px > 8) px = 8;
        else if (px < -8) px = -8;

        el.style.setProperty('--cf-tx', (-d * 22).toFixed(1) + 'px');
        el.style.setProperty('--cf-tz', (-depth * 110).toFixed(1) + 'px');
        el.style.setProperty('--cf-ry', (-d * 26).toFixed(2) + 'deg');
        el.style.setProperty('--cf-sc', (1 - depth * 0.05).toFixed(3));
        el.style.setProperty('--cf-op', (1 - depth * 0.22).toFixed(3));
        el.style.setProperty('--cf-px', px.toFixed(2) + 'px');

        const centre = ad < 0.45;
        if (el.classList.contains('is-center') !== centre) el.classList.toggle('is-center', centre);
      }

      return true;
    }

    function tick() {
      rafId = window.requestAnimationFrame(tick);
      // One cheap measurement decides whether anything changed. The track only
      // moves horizontally when the slide transform or the drag-scroll moves it,
      // so a plain vertical scroll leaves it put — and re-reading every card's
      // offset and re-writing six custom properties per card for an unchanged
      // frame is the layout thrash that made phones stutter.
      const left = track!.getBoundingClientRect().left;
      if (lastLeft !== null && Math.abs(left - lastLeft) < 0.5) return;
      // Only remember the position once a pass has really been applied, so a
      // frame that could not measure (a zero-width container) is retried on the
      // next frame instead of being cached as "nothing changed".
      if (update()) lastLeft = left;
    }

    function start() {
      if (rafId || !built) return;
      // Force a fresh pass: the track may have been repositioned while stopped.
      lastLeft = null;
      rafId = window.requestAnimationFrame(tick);
    }

    function stop() {
      if (!rafId) return;
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function enable() {
      if (built) return;
      for (let i = 0; i < items.length; i++) buildGalleryItem(items[i]);
      built = true;
      if (inView && !document.hidden) start();
    }

    function disable() {
      stop();
      if (!built) return;
      for (let i = 0; i < items.length; i++) teardownGalleryItem(items[i]);
      built = false;
    }

    let io: IntersectionObserver | null = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (let i = 0; i < entries.length; i++) inView = entries[i].isIntersecting;
          if (inView && !document.hidden) start();
          else stop();
        },
        { rootMargin: '150px 0px' }
      );
      io.observe(section);
    } else {
      inView = true;
    }

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (inView) start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    let wasDesktop = galleryCoverflow();
    if (wasDesktop) enable();

    const onResize = () => {
      const nowDesktop = galleryCoverflow();
      if (nowDesktop === wasDesktop) return;
      wasDesktop = nowDesktop;
      if (nowDesktop) enable();
      else disable();
    };
    window.addEventListener('resize', onResize);

    const motion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => {
      if (motion.matches) disable();
      else if (galleryCoverflow()) enable();
    };
    if (motion && motion.addEventListener) motion.addEventListener('change', onMotion);

    return () => {
      if (io) io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      if (motion && motion.removeEventListener) motion.removeEventListener('change', onMotion);
      disable();
    };
  }, []);

  return null;
}
