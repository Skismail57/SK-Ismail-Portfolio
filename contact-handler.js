// Contact section: the contact form — validation, JSON submit to /api/contact
// and inline feedback on the page.
(function () {
    'use strict';

    function setInline(el, text, color) {
        if (!el) return;
        el.textContent = text || '';
        el.style.color = color || '';
    }

    function initContactForm() {
        const form = document.getElementById('contactForm');
        const messageDiv = document.getElementById('formMessage');
        const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
        const submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
        const planeIcon = submitBtn ? submitBtn.querySelector('.send-icon') : null;

        if (!form) return;

        form.addEventListener('submit', async function (e) {
            e.preventDefault();

            const name = document.getElementById('username').value.trim();
            const email = document.getElementById('email').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const message = document.getElementById('message').value.trim();

            // Client-side validation. The form is `novalidate` so the message
            // is ours, not the browser's default bubble.
            const missing = [];
            if (!name) missing.push('name');
            if (!email) missing.push('email');
            if (!message) missing.push('message');
            if (missing.length) {
                setInline(messageDiv, 'Please fill in your ' + missing.join(', ') + '.', '#ffd166');
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                setInline(messageDiv, 'Please enter a valid email address.', '#ffd166');
                return;
            }

            submitBtn.disabled = true;
            if (submitLabel) submitLabel.textContent = 'SENDING...';
            setInline(messageDiv, 'Sending message…', '#bfe9ff');

            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: name, email: email, phone: phone, message: message })
                });

                const result = await response.json();

                if (result && result.success) {
                    setInline(messageDiv, '✓ Message sent! Thank you for contacting me.', '#34e2c4');
                    form.reset();

                    // Fly the paper plane away as a "sent" gesture.
                    if (planeIcon) {
                        planeIcon.classList.remove('fly-away');
                        void planeIcon.offsetWidth; // restart the animation if re-sent
                        planeIcon.classList.add('fly-away');
                        setTimeout(function () { planeIcon.classList.remove('fly-away'); }, 1250);
                    }

                    // Release the 3D message particles from the send button.
                    if (typeof window.__contactBurst === 'function') window.__contactBurst();

                    setTimeout(function () { setInline(messageDiv, '', ''); }, 5000);
                } else {
                    const msg = (result && (result.message || result.error)) || 'Please try again.';
                    setInline(messageDiv, '✗ ' + msg, '#ff8080');
                }
            } catch (error) {
                setInline(messageDiv, '✗ Error sending message. Please try again later.', '#ff8080');
                console.error('Contact form error:', error);
            } finally {
                submitBtn.disabled = false;
                if (submitLabel) submitLabel.textContent = 'Send Message';
            }
        });
    }

    // The Next.js build loads this file after hydration, by which point
    // DOMContentLoaded has already fired — so run the init immediately in that
    // case and keep the original deferred-script behaviour otherwise.
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initContactForm);
    } else {
        initContactForm();
    }
})();
