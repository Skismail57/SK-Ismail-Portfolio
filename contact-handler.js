// Contact section interactions:
//   1. the contact form — validation, JSON submit to /api/contact, toast feedback
//   2. the copy-email button beside the email address
//   3. the resume viewer modal (View resume → dialog, Esc / click-outside to close)
(function () {
    'use strict';

    /* ---------- Toast feedback ---------- */
    const ICONS = { success: 'fa-circle-check', error: 'fa-circle-exclamation', info: 'fa-circle-info' };

    function showToast(message, type) {
        const stack = document.getElementById('toastStack');
        if (!stack) return;

        const toast = document.createElement('div');
        toast.className = 'toast toast--' + (type || 'info');
        toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

        const icon = document.createElement('i');
        icon.className = 'fas ' + (ICONS[type] || ICONS.info);
        icon.setAttribute('aria-hidden', 'true');

        const text = document.createElement('span');
        text.className = 'toast__text';
        text.textContent = message;

        toast.appendChild(icon);
        toast.appendChild(text);
        stack.appendChild(toast);

        // Move to the visible state on the next frame so the transition runs.
        requestAnimationFrame(function () { toast.classList.add('is-visible'); });

        setTimeout(function () {
            toast.classList.remove('is-visible');
            setTimeout(function () { toast.remove(); }, 400);
        }, 3800);
    }

    document.addEventListener('DOMContentLoaded', function () {
        /* ---------- Contact form ---------- */
        const form = document.getElementById('contactForm');
        const messageDiv = document.getElementById('formMessage');
        const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
        const submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
        const planeIcon = submitBtn ? submitBtn.querySelector('.send-icon') : null;
        const simulateError = document.getElementById('simulateError');

        function setInline(text, color) {
            if (!messageDiv) return;
            messageDiv.textContent = text || '';
            messageDiv.style.color = color || '';
        }

        if (form) {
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
                    setInline('Please fill in your ' + missing.join(', ') + '.', '#ffd166');
                    return;
                }
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                    setInline('Please enter a valid email address.', '#ffd166');
                    return;
                }

                // Demo toggle: show the red error toast without touching the server.
                if (simulateError && simulateError.checked) {
                    setInline('✗ Something went wrong. Please try again.', '#ff8080');
                    showToast('Something went wrong. Please try again.', 'error');
                    return;
                }

                submitBtn.disabled = true;
                if (submitLabel) submitLabel.textContent = 'SENDING...';
                setInline('Sending message…', '#bfe9ff');

                try {
                    const response = await fetch('/api/contact', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ username: name, email: email, phone: phone, message: message })
                    });

                    const result = await response.json();

                    if (result && result.success) {
                        setInline('', '');
                        showToast('Message sent!', 'success');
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
                    } else {
                        const msg = (result && (result.message || result.error)) || 'Please try again.';
                        setInline('✗ ' + msg, '#ff8080');
                        showToast(msg, 'error');
                    }
                } catch (error) {
                    setInline('✗ Error sending message. Please try again later.', '#ff8080');
                    showToast('Could not reach the server. Please try again later.', 'error');
                    console.error('Contact form error:', error);
                } finally {
                    submitBtn.disabled = false;
                    if (submitLabel) submitLabel.textContent = 'Send Message';
                }
            });
        }

        /* ---------- Copy email ---------- */
        const copyBtn = document.getElementById('copyEmailBtn');
        if (copyBtn) {
            copyBtn.addEventListener('click', async function () {
                const email = copyBtn.getAttribute('data-email') || '';
                try {
                    await navigator.clipboard.writeText(email);
                } catch (err) {
                    // Fallback for older browsers / non-secure contexts.
                    const ta = document.createElement('textarea');
                    ta.value = email;
                    ta.setAttribute('readonly', '');
                    ta.style.position = 'fixed';
                    ta.style.opacity = '0';
                    document.body.appendChild(ta);
                    ta.select();
                    try { document.execCommand('copy'); } catch (e) { /* ignore */ }
                    ta.remove();
                }
                showToast('Email copied to clipboard', 'success');
                copyBtn.classList.add('is-copied');
                setTimeout(function () { copyBtn.classList.remove('is-copied'); }, 1200);
            });
        }

        /* ---------- Resume viewer modal ---------- */
        const modal = document.getElementById('resumeModal');
        const openBtn = document.getElementById('viewResumeBtn');
        const closeBtn = document.getElementById('resumeModalClose');
        const panel = document.getElementById('resumeModalPanel');

        if (modal && openBtn) {
            let lastFocused = null;

            function openModal() {
                lastFocused = document.activeElement;
                modal.classList.add('is-open');
                modal.setAttribute('aria-hidden', 'false');
                document.body.classList.add('modal-open');
                // Defer the focus by a frame: the panel is still mid-transition
                // from `visibility: hidden`, and a hidden element cannot take focus.
                const target = closeBtn || panel;
                requestAnimationFrame(function () {
                    if (target) { try { target.focus({ preventScroll: true }); } catch (e) { target.focus(); } }
                });
            }

            function closeModal() {
                if (!modal.classList.contains('is-open')) return;
                modal.classList.remove('is-open');
                modal.setAttribute('aria-hidden', 'true');
                document.body.classList.remove('modal-open');
                if (lastFocused) { try { lastFocused.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
            }

            openBtn.addEventListener('click', openModal);
            if (closeBtn) closeBtn.addEventListener('click', closeModal);
            modal.querySelectorAll('[data-resume-close]').forEach(function (el) {
                el.addEventListener('click', closeModal);
            });

            document.addEventListener('keydown', function (e) {
                if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
            });

            // Keep Tab inside the panel while it is open.
            if (panel) {
                panel.addEventListener('keydown', function (e) {
                    if (e.key !== 'Tab') return;
                    const focusables = panel.querySelectorAll('a[href], button:not([disabled])');
                    if (!focusables.length) return;
                    const first = focusables[0];
                    const last = focusables[focusables.length - 1];
                    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
                    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
                });
            }
        }
    });
})();
