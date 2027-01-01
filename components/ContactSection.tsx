'use client';

/**
 * ContactSection — port of index.html:797–861.
 *
 * Markup is byte-for-byte identical (image paths rebased from `public/…` /
 * `images/…` to root-absolute URLs because Next serves /public at /). The form
 * behaviour is ported from contact-handler.js into handleSubmit below:
 * client-side validation, JSON POST to /api/contact, the SENDING…/Send Message
 * label swap, the paper-plane "fly away" gesture, window.__contactBurst() and
 * the colour-coded inline feedback with a 5 s auto-clear.
 */

import { useRef } from 'react';

export default function ContactSection() {
  const formRef = useRef<HTMLFormElement>(null);
  const messageRef = useRef<HTMLDivElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);
  const submitLabelRef = useRef<HTMLSpanElement>(null);
  const planeIconRef = useRef<HTMLImageElement>(null);

  function setInline(text: string, color: string) {
    const el = messageRef.current;
    if (!el) return;
    el.textContent = text || '';
    el.style.color = color || '';
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const data = new FormData(e.currentTarget);
    const name = String(data.get('username') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const message = String(data.get('message') || '').trim();

    // Client-side validation. The form is `noValidate` so the message is ours,
    // not the browser's default bubble.
    const missing: string[] = [];
    if (!name) missing.push('name');
    if (!email) missing.push('email');
    if (!message) missing.push('message');
    if (missing.length) {
      setInline('Please fill in your ' + missing.join(', ') + '.', '#ffd166');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInline('Please enter a valid email address.', '#ffd166');
      return;
    }

    const submitBtn = submitBtnRef.current;
    if (submitBtn) submitBtn.disabled = true;
    if (submitLabelRef.current) submitLabelRef.current.textContent = 'SENDING...';
    setInline('Sending message…', '#bfe9ff');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: name, email, phone, message }),
      });

      const result = await response.json();

      if (result && result.success) {
        setInline('✓ Message sent! Thank you for contacting me.', '#34e2c4');
        formRef.current?.reset();

        // Fly the paper plane away as a "sent" gesture.
        const planeIcon = planeIconRef.current;
        if (planeIcon) {
          planeIcon.classList.remove('fly-away');
          void planeIcon.offsetWidth; // restart the animation if re-sent
          planeIcon.classList.add('fly-away');
          setTimeout(() => planeIcon.classList.remove('fly-away'), 1250);
        }

        // Release the 3D message particles from the send button.
        const burst = (window as unknown as { __contactBurst?: () => void }).__contactBurst;
        if (typeof burst === 'function') burst();

        setTimeout(() => setInline('', ''), 5000);
      } else {
        const msg = (result && (result.message || result.error)) || 'Please try again.';
        setInline('✗ ' + msg, '#ff8080');
      }
    } catch (error) {
      setInline('✗ Error sending message. Please try again later.', '#ff8080');
      console.error('Contact form error:', error);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabelRef.current) submitLabelRef.current.textContent = 'Send Message';
    }
  }

  return (
    <section id="contact" className="contact-section">
      <div className="contact-container">
        {/* Left Side with Profile Image */}
        <div className="contact-left">
          <div className="contact-info">
            <h2 style={{ textAlign: 'center' }}>
              <img className="heading-icon" src="/icons/social/handshake.webp" alt="" loading="lazy" decoding="async" />
              Let&apos;s get in touch
            </h2>
            <div className="profile-circle">
              <div className="profile-image">
                <picture>
                  <source type="image/webp" srcSet="/images/your-photo-800.webp 800w, /images/your-photo-1400.webp 1400w" sizes="296px" />
                  <img src="/images/your-photo.png" loading="lazy" decoding="async" alt="S K Ismail Profile" width="1705" height="1920" />
                </picture>
              </div>
            </div>
            <p>Let&apos;s be connected to find solutions in dynamic environment to solve real-time problem by working together.</p>
            <div className="contact-details">
              <p>
                <a className="contact-detail-link" href="https://www.google.com/maps/search/?api=1&query=Bengaluru%20560070%2C%20Karnataka%2C%20India" target="_blank" rel="noopener noreferrer" aria-label="Open Bengaluru 560070 on Google Maps">
                  <img className="contact-detail-icon" src="/icons/social/mappin.webp" alt="Location" loading="lazy" decoding="async" />
                </a>
                {' '}Bengaluru-560070
              </p>
              <p>
                <a className="contact-detail-link" href="mailto:shaikhmismail66@gmail.com" aria-label="Email shaikhmismail66@gmail.com">
                  <img className="contact-detail-icon" src="/icons/social/gmail.webp" alt="Email" loading="lazy" decoding="async" />
                </a>
                {' '}shaikhmismail66@gmail.com
              </p>
              <p>
                <a className="contact-detail-link" href="tel:+918904851665" aria-label="Call +91 8904851665">
                  <img className="contact-detail-icon" src="/icons/social/call.webp" alt="Call" loading="lazy" decoding="async" />
                </a>
                {' '}+91 8904851665
              </p>
            </div>
            <p className="connect-text">Connect with us :</p>
            <div className="social-icons">
              <a href="https://www.linkedin.com/in/s-k-ismail-b5ba942b7" target="_blank" rel="noreferrer"><img src="/icons/social/linkedin.webp" alt="LinkedIn" loading="lazy" decoding="async" /></a>
              <a href="https://github.com/Skismail57" target="_blank" rel="noreferrer"><img src="/icons/social/github.webp" alt="GitHub" loading="lazy" decoding="async" /></a>
              <a href="mailto:shaikhmismail66@gmail.com"><img src="/icons/social/gmail.webp" alt="Gmail" loading="lazy" decoding="async" /></a>
              <a href="https://wa.me/918904851665" target="_blank" rel="noreferrer"><img src="/icons/social/whatsapp.webp" alt="WhatsApp" loading="lazy" decoding="async" /></a>
            </div>

            {/* Resume Section */}
            <div className="resume-section">
              <div className="resume-buttons">
                <a href="/resume/S_K_Ismail_Resume.pdf" target="_blank" rel="noopener noreferrer" className="resume-btn view-btn" aria-label="View S K Ismail resume PDF (opens in a new tab)">
                  <img src="/icons/skills/view-resume-button.svg" alt="View Resume" width="220" height="52" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side Contact Form */}
        <div className="contact-right">
          <div className="contact-form-container">
            <h2 style={{ textAlign: 'center' }}>
              <img className="heading-icon" src="/icons/social/headphone.webp" alt="" loading="lazy" decoding="async" />
              Contact us
            </h2>
            <form className="contact-form" id="contactForm" ref={formRef} onSubmit={handleSubmit} noValidate>
              <div className="input-group">
                <input type="text" id="username" name="username" required />
                <label htmlFor="username">Username</label>
              </div>
              <div className="input-group">
                <input type="email" id="email" name="email" required />
                <label htmlFor="email">Email</label>
              </div>
              <div className="input-group">
                <input type="tel" id="phone" name="phone" required />
                <label htmlFor="phone">Phone</label>
              </div>
              <div className="input-group">
                <textarea id="message" name="message" rows={5} required></textarea>
                <label htmlFor="message">Message</label>
              </div>
              <button type="submit" ref={submitBtnRef}>
                <img className="send-icon" ref={planeIconRef} src="/icons/social/paper-plane.webp" alt="" loading="lazy" decoding="async" />
                <span className="btn-label" ref={submitLabelRef}>Send Message</span>
              </button>
            </form>
            <div id="formMessage" ref={messageRef} style={{ marginTop: 20, textAlign: 'center', minHeight: 24 }}></div>
          </div>
        </div>
      </div>
    </section>
  );
}
