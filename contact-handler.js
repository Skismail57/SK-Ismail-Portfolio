// Contact Form Handler
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('contactForm');
    const messageDiv = document.getElementById('formMessage');
    const submitBtn = form.querySelector('button[type="submit"]');
    const submitLabel = submitBtn.querySelector('.btn-label');
    const planeIcon = submitBtn.querySelector('.send-icon');

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const formData = {
            username: document.getElementById('username').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            message: document.getElementById('message').value
        };

        // Disable button and show loading
        submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = 'SENDING...';
        messageDiv.innerHTML = '<p style="color: #0a66c2;">Sending message...</p>';

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const result = await response.json();

            if (result.success) {
                messageDiv.innerHTML = '<p style="color: white; font-weight: bold;">✓ Message sent successfully! Thank you for contacting me.</p>';
                form.reset();

                // Fly the paper plane away as a "sent" gesture.
                if (planeIcon) {
                    planeIcon.classList.remove('fly-away');
                    void planeIcon.offsetWidth; // restart the animation if re-sent
                    planeIcon.classList.add('fly-away');
                    setTimeout(() => planeIcon.classList.remove('fly-away'), 1250);
                }

                // Phase 11: release the 3D message particles from the send button.
                if (typeof window.__contactBurst === 'function') window.__contactBurst();

                // Clear success message after 5 seconds
                setTimeout(() => {
                    messageDiv.innerHTML = '';
                }, 5000);
            } else {
                messageDiv.innerHTML = '<p style="color: #dc3545;">✗ Failed to send message. ' + (result.error || 'Please try again.') + '</p>';
            }
        } catch (error) {
            messageDiv.innerHTML = '<p style="color: #dc3545;">✗ Error sending message. Please try again later.</p>';
            console.error('Contact form error:', error);
        } finally {
            // Re-enable button
            submitBtn.disabled = false;
            if (submitLabel) submitLabel.textContent = 'Send Message';
        }
    });
});