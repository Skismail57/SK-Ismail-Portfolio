'use client';

import { useCallback, useEffect, useRef } from 'react';

// Faithful port of the "Mobile Menu Toggle" + "Header scrolled state" blocks in
// script.js, plus the markup that used to sit at index.html:68-106.
export default function Navbar() {
  const navRef = useRef<HTMLElement>(null);
  const navLinksRef = useRef<HTMLUListElement>(null);
  const menuIconRef = useRef<HTMLButtonElement>(null);

  const syncMenuState = useCallback((open: boolean) => {
    const toggle = menuIconRef.current;
    if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    // Drives the dimmed backdrop + frosted panel visibility (see style.css).
    document.body.classList.toggle('nav-open', !!open);
  }, []);

  const toggleMenu = useCallback(
    (force?: boolean) => {
      const navLinks = navLinksRef.current;
      if (!navLinks) return;
      const open = typeof force === 'boolean' ? force : !navLinks.classList.contains('show');
      navLinks.classList.toggle('show', open);
      syncMenuState(open);

      // Move focus into the panel so keyboard users can tab straight through it.
      if (open) {
        const first = navLinks.querySelector('a');
        if (first) {
          requestAnimationFrame(() => {
            try {
              first.focus({ preventScroll: true });
            } catch {
              first.focus();
            }
          });
        }
      }
    },
    [syncMenuState]
  );

  useEffect(() => {
    const nav = navRef.current;
    const navLinks = navLinksRef.current;
    const menuIcon = menuIconRef.current;
    if (!nav || !navLinks) return;

    const closeMobileMenu = (restoreFocus: boolean) => {
      if (!navLinks.classList.contains('show')) return;
      navLinks.classList.remove('show');
      syncMenuState(false);
      if (restoreFocus && menuIcon) {
        try {
          menuIcon.focus({ preventScroll: true });
        } catch {
          menuIcon.focus();
        }
      }
    };

    const links = Array.from(navLinks.querySelectorAll('a'));
    const onLinkClick = () => closeMobileMenu(false);
    links.forEach((link) => link.addEventListener('click', onLinkClick));

    const onDocumentClick = (event: MouseEvent) => {
      if (!navLinks.classList.contains('show')) return;
      const target = event.target as Node;
      if (navLinks.contains(target) || (menuIcon && menuIcon.contains(target))) return;
      closeMobileMenu(false);
    };
    document.addEventListener('click', onDocumentClick);

    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeMobileMenu(true);
    };
    document.addEventListener('keydown', onKeydown);

    // Tapping the dimmed backdrop behind the panel closes the menu.
    const overlay = document.getElementById('navOverlay');
    const onOverlayClick = () => closeMobileMenu(true);
    if (overlay) overlay.addEventListener('click', onOverlayClick);

    // Once the page moves past the hero the header gets a mostly-solid
    // background and a thin border. This component is now the only owner of the
    // `scrolled` class — the old unified scroll handler in script.js toggled the
    // same class at >50px, and because it registered after this one it was its
    // value that won. The threshold is kept at 50px so the look is unchanged.
    const updateScrolled = () => nav.classList.toggle('scrolled', window.scrollY > 50);
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });

    return () => {
      links.forEach((link) => link.removeEventListener('click', onLinkClick));
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('keydown', onKeydown);
      if (overlay) overlay.removeEventListener('click', onOverlayClick);
      window.removeEventListener('scroll', updateScrolled);
    };
  }, [syncMenuState]);

  return (
    <>
      <nav className="navbar" ref={navRef}>
        <div className="nav-container">
          <div className="logo">
            <picture>
              <source type="image/svg+xml" srcSet="/icons/social/portfolio-icon-v7.svg" />
              <img
                src="/icons/social/portfolio-icon-v7.webp"
                alt="S K Ismail portfolio logo"
                className="nav-logo-img"
                width="40"
                height="40"
                decoding="async"
              />
            </picture>
            <span className="logo-text">S K Ismail</span>
          </div>

          <div className="nav-box">
            <ul id="nav-links" ref={navLinksRef}>
              <li>
                <a href="#home" className="nav-link active">
                  Home
                </a>
              </li>
              <li>
                <a href="#about" className="nav-link">
                  About
                </a>
              </li>
              <li>
                <a href="#experience" className="nav-link">
                  Experience
                </a>
              </li>
              <li>
                <a href="#tech-stack" className="nav-link">
                  Tech Stack
                </a>
              </li>
              <li>
                <a href="#services" className="nav-link">
                  My Skills
                </a>
              </li>
              <li>
                <a href="#qualification" className="nav-link">
                  Qualification
                </a>
              </li>
              <li>
                <a href="#projects" className="nav-link">
                  Projects
                </a>
              </li>
              <li>
                <a href="#gallery" className="nav-link">
                  Gallery
                </a>
              </li>
              <li>
                <a href="#contact" className="nav-link">
                  Contact
                </a>
              </li>
            </ul>
          </div>

          <div className="nav-social">
            <a
              href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7"
              className="social-icon"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn profile"
            >
              <img src="/icons/nav/linkedin.png" alt="LinkedIn" width="22" height="22" decoding="async" />
            </a>
            <a
              href="https://github.com/Skismail57"
              className="social-icon"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub profile"
            >
              <img src="/icons/nav/github.png" alt="GitHub" width="22" height="22" decoding="async" />
            </a>
            <a href="mailto:shaikhmismail66@gmail.com" className="social-icon" aria-label="Send email">
              <img src="/icons/nav/gmail.png" alt="Gmail" width="22" height="22" decoding="async" />
            </a>
            <a
              href="https://wa.me/918904851665"
              className="social-icon"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat on WhatsApp"
            >
              <img src="/icons/nav/whatsapp.png" alt="WhatsApp" width="22" height="22" decoding="async" />
            </a>
          </div>

          <div className="nav-controls">
            <button
              type="button"
              className="menu-icon"
              id="menuToggle"
              aria-label="Open navigation menu"
              aria-controls="nav-links"
              aria-expanded="false"
              onClick={() => toggleMenu()}
              ref={menuIconRef}
            >
              ☰
            </button>
          </div>
        </div>
      </nav>

      {/* Dimmed backdrop shown behind the open mobile menu (tap to close) */}
      <div className="nav-overlay" id="navOverlay" aria-hidden="true" />
    </>
  );
}
