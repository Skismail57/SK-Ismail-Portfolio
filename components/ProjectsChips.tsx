'use client';

/**
 * ProjectsChips — port of the inline "projects +N chip / sticky-stack fit"
 * script that used to live in app/layout.tsx (index.html:1032-1098).
 *
 * On phones/tablets each project card shows at most six technology chips plus a
 * "+N" chip that expands the rest, and the sticky stack of cards is measured so
 * its pinned offset (`--top0`) and step (`--hh`) keep the buttons on screen (or
 * the stack is un-pinned with `.no-stick` when there is no room). Renders
 * nothing of its own.
 */

import { useEffect } from 'react';

const MAX_CHIPS = 6;

export default function ProjectsChips() {
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const stack = document.getElementById('stack');
    const sec = document.getElementById('projects');
    if (!stack || !sec) return;

    function addMore(chips: Element) {
      if (chips.querySelector('.chip-more')) return;
      const n = chips.querySelectorAll('.chip').length;
      if (n <= MAX_CHIPS) return;
      const b = document.createElement('span');
      b.className = 'chip txt chip-more';
      b.setAttribute('role', 'button');
      b.setAttribute('tabindex', '0');
      b.setAttribute('aria-label', 'Show all technologies');
      b.textContent = '+' + (n - MAX_CHIPS);
      chips.appendChild(b);
    }

    function fit() {
      if (!sec) return;
      sec.style.removeProperty('--top0');
      sec.style.removeProperty('--hh');
      sec.classList.remove('no-stick');
      if (!mq.matches) return;
      let tallest = 0;
      if (stack) {
        stack.querySelectorAll('.card').forEach((c) => {
          tallest = Math.max(tallest, (c as HTMLElement).offsetHeight);
        });
      }
      const MIN_TOP = 62;
      const TOP = 72;
      const HH = 34;
      const AIR = 8;
      const maxTop = window.innerHeight - tallest - AIR; /* lowest pin that keeps the buttons on screen */
      if (maxTop < MIN_TOP) {
        sec.classList.add('no-stick');
        return;
      }
      const span = maxTop - TOP;
      if (span >= 3 * HH) return; /* roomy: default 72px + 34px steps */
      const top0 = Math.max(MIN_TOP, Math.min(TOP, maxTop - 3 * 12));
      sec.style.setProperty('--top0', top0 + 'px');
      sec.style.setProperty('--hh', Math.max(10, Math.floor((maxTop - top0) / 3)) + 'px');
    }

    function prepare() {
      if (!stack) return;
      stack.querySelectorAll('.chips').forEach((c) => {
        if (mq.matches) addMore(c);
        else {
          const m = c.querySelector('.chip-more');
          if (m) m.remove();
          c.classList.remove('chips-expanded');
        }
      });
      fit();
    }

    function toggleChips(more: HTMLElement) {
      const chips = more.closest('.chips');
      if (!chips) return;
      const open = chips.classList.toggle('chips-expanded');
      const n = chips.querySelectorAll('.chip').length - 1;
      more.textContent = open ? '\u2212' : '+' + (n - MAX_CHIPS);
      more.setAttribute('aria-label', open ? 'Show fewer technologies' : 'Show all technologies');
      fit();
    }

    const onClick = (e: MouseEvent) => {
      const m = (e.target as Element | null)?.closest('.chip-more') as HTMLElement | null;
      if (m && mq.matches) toggleChips(m);
    };
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const m = (e.target as Element | null)?.closest('.chip-more') as HTMLElement | null;
      if (m && mq.matches) {
        e.preventDefault();
        toggleChips(m);
      }
    };
    const onResize = () => fit();

    stack.addEventListener('click', onClick);
    stack.addEventListener('keydown', onKeydown);
    const observer = new MutationObserver(prepare);
    observer.observe(stack, { childList: true });
    if (mq.addEventListener) mq.addEventListener('change', prepare);
    window.addEventListener('resize', onResize);
    window.addEventListener('load', prepare);
    prepare();

    return () => {
      stack.removeEventListener('click', onClick);
      stack.removeEventListener('keydown', onKeydown);
      observer.disconnect();
      if (mq.removeEventListener) mq.removeEventListener('change', prepare);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('load', prepare);
      if (sec) {
        sec.style.removeProperty('--top0');
        sec.style.removeProperty('--hh');
        sec.classList.remove('no-stick');
      }
      stack.querySelectorAll('.chip-more').forEach((m) => m.remove());
      stack.querySelectorAll('.chips').forEach((c) => c.classList.remove('chips-expanded'));
    };
  }, []);

  return null;
}
