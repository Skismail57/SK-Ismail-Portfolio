'use client';

/**
 * FooterSection — port of index.html:864–945.
 *
 * Markup is byte-for-byte identical (image paths rebased from `public/…` to
 * root-absolute `/…`). The only behaviour the original footer owned was the
 * inline `#footerYear` script; it is reproduced here with a mount effect so the
 * copyright year is always the visitor's current year, exactly as before.
 */

import { useEffect } from 'react';

const QUICK_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#about', label: 'About' },
  { href: '#experience', label: 'Experience' },
  { href: '#tech-stack', label: 'Tech Stack' },
  { href: '#services', label: 'My Skills' },
  { href: '#qualification', label: 'Qualification' },
  { href: '#projects', label: 'Projects' },
  { href: '#gallery', label: 'Gallery' },
  { href: '#contact', label: 'Contact' },
];

export default function FooterSection() {
  useEffect(() => {
    const y = document.getElementById('footerYear');
    if (y) y.textContent = String(new Date().getFullYear());
  }, []);

  return (
    <footer className="footer" id="footer">
      <div className="footer-wrap">

        {/* CTA band */}
        <div className="footer-cta">
          <div className="footer-cta-text">
            <h3>Let&apos;s work together</h3>
            <p>I&apos;m actively seeking a role where I can contribute my skills, keep learning and grow with a great team. Let&apos;s connect and build something great together.</p>
          </div>
          <a href="#contact" className="footer-cta-btn">
            Hire me
            <img src="/icons/social/paper-plane.webp" alt="" loading="lazy" decoding="async" />
          </a>
        </div>

        <div className="footer-grid">

          {/* Brand */}
          <div className="footer-brand">
            <h2><span className="footer-brand-icon"><i className="fa-solid fa-code"></i></span> <span className="footer-brand-name">S K Ismail</span></h2>
            <p>Thank you for visiting my personal portfolio. Let&apos;s connect to find solutions in a dynamic environment and solve real-time problems by working together.</p>
            <span className="footer-badge"><span className="footer-badge-dot"></span> Available for work</span>
            <div className="footer-socials">
              <a className="fs-in" href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile">
                <picture><source type="image/webp" srcSet="/icons/skills/Glowing%20Glass%20LinkedIn%20Icon.webp" /><img src="/icons/skills/Glowing Glass LinkedIn Icon.png" alt="LinkedIn" loading="lazy" decoding="async" /></picture>
              </a>
              <a className="fs-gh" href="https://github.com/Skismail57" target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
                <picture><source type="image/webp" srcSet="/icons/skills/Neon%20Purple%20GitHub%20Glass%20Icon.webp" /><img src="/icons/skills/Neon Purple GitHub Glass Icon.png" alt="GitHub" loading="lazy" decoding="async" /></picture>
              </a>
              <a className="fs-gm" href="mailto:shaikhmismail66@gmail.com" aria-label="Send email"><img src="/icons/social/gmail.webp" alt="Gmail" loading="lazy" decoding="async" /></a>
              <a className="fs-wa" href="https://wa.me/918904851665" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <picture><source type="image/webp" srcSet="/icons/skills/Glossy%20Neon%20WhatsApp%20Icon.webp" /><img src="/icons/skills/Glossy Neon WhatsApp Icon.png" alt="WhatsApp" loading="lazy" decoding="async" /></picture>
              </a>
            </div>
          </div>

          {/* Quick links */}
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul className="footer-links">
              {QUICK_LINKS.map((link) => (
                <li key={link.href}><a href={link.href}><i className="fa-solid fa-chevron-right"></i> {link.label}</a></li>
              ))}
            </ul>
          </div>

          {/* Contact info */}
          <div className="footer-col">
            <h4>Contact Info</h4>
            <ul className="footer-info">
              <li>
                <a className="footer-info-link" href="tel:+918904851665" aria-label="Call +91 8904851665">
                  <picture><source type="image/webp" srcSet="/icons/skills/Glowing%20Blue%20Call%20Icon.webp" /><img className="footer-info-icon" src="/icons/skills/Glowing Blue Call Icon.png" alt="" loading="lazy" decoding="async" /></picture>
                </a>
                <a href="tel:+918904851665">+91 8904851665</a>
              </li>
              <li>
                <a className="footer-info-link" href="mailto:shaikhmismail66@gmail.com" aria-label="Email shaikhmismail66@gmail.com">
                  <img className="footer-info-icon" src="/icons/social/gmail.webp" alt="" loading="lazy" decoding="async" />
                </a>
                <a href="mailto:shaikhmismail66@gmail.com">shaikhmismail66@gmail.com</a>
              </li>
              <li>
                <a className="footer-info-link" href="https://www.google.com/maps/search/?api=1&query=Bengaluru%20560070%2C%20Karnataka%2C%20India" target="_blank" rel="noopener noreferrer" aria-label="Open Bengaluru 560070 on Google Maps">
                  <picture><source type="image/webp" srcSet="/icons/skills/Glossy%20Neon%20Map%20Pin%20Icon.webp" /><img className="footer-info-icon" src="/icons/skills/Glossy Neon Map Pin Icon.png" alt="" loading="lazy" decoding="async" /></picture>
                </a>
                <a href="https://www.google.com/maps/search/?api=1&query=Bengaluru%20560070%2C%20Karnataka%2C%20India" target="_blank" rel="noopener noreferrer">Bengaluru, India - 560070</a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="footer-bottom">
          <span>&copy; <span id="footerYear"></span> <b>S K Ismail</b>. All rights reserved.</span>
          <a className="footer-top" href="#home" aria-label="Back to top"><i className="fa-solid fa-chevron-up"></i> Back to top</a>
          <span>Designed with <i className="fa-solid fa-heart footer-heart"></i> by <span className="footer-accent">S K Ismail</span></span>
        </div>

      </div>
    </footer>
  );
}
