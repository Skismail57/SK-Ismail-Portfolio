'use client';

/**
 * AboutReadMore — port of the inline "About Me Read more" script that used to
 * live in app/layout.tsx (index.html:1003-1031).
 *
 * On phones the About Me copy is clamped to the first paragraph and a "Read
 * more" button expands the rest. Every paragraph after the first is moved into
 * a `.about-more` wrapper, the button toggles `.about-open` on `.about-text`,
 * and a `data-rm` marker keeps setup to a single run (which also makes React's
 * StrictMode double-mount idempotent). Renders nothing of its own.
 */

import { useEffect } from 'react';

export default function AboutReadMore() {
  useEffect(() => {
    const text = document.querySelector<HTMLElement>('.about-text');
    if (!text || text.getAttribute('data-rm')) return;
    const paragraphs = text.querySelectorAll<HTMLParagraphElement>(':scope > p');
    if (paragraphs.length < 2) return;

    const more = document.createElement('div');
    more.className = 'about-more';
    for (let i = 1; i < paragraphs.length; i++) more.appendChild(paragraphs[i]);
    paragraphs[0].insertAdjacentElement('afterend', more);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'about-readmore';
    btn.textContent = 'Read more';
    btn.setAttribute('aria-expanded', 'false');
    more.insertAdjacentElement('afterend', btn);

    const onClick = () => {
      const open = text.classList.toggle('about-open');
      btn.textContent = open ? 'Show less' : 'Read more';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    btn.addEventListener('click', onClick);
    text.setAttribute('data-rm', '1');

    return () => {
      btn.removeEventListener('click', onClick);
      // Move the paragraphs back and drop the added nodes so a remount starts
      // from the same markup (dev/StrictMode).
      while (more.firstChild) text.insertBefore(more.firstChild, more);
      more.remove();
      btn.remove();
      text.removeAttribute('data-rm');
      text.classList.remove('about-open');
    };
  }, []);

  return null;
}
