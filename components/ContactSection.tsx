/**
 * ContactSection — markup-only port of index.html:797–861.
 *
 * The form (validation, JSON POST to /api/contact and inline feedback) is wired
 * by contact-handler.js (loaded from /public), which looks up #contactForm /
 * #formMessage / button[type="submit"] / .btn-label / .send-icon — all kept
 * verbatim below. Image paths are rebased from the original `public/…` /
 * `images/…` literals to root-absolute URLs because Next serves /public at /.
 */

export default function ContactSection() {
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
            <form className="contact-form" id="contactForm" noValidate>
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
              <button type="submit">
                <img className="send-icon" src="/icons/social/paper-plane.webp" alt="" loading="lazy" decoding="async" />
                <span className="btn-label">Send Message</span>
              </button>
            </form>
            <div id="formMessage" style={{ marginTop: 20, textAlign: 'center', minHeight: 24 }}></div>
          </div>
        </div>
      </div>
    </section>
  );
}
