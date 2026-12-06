// Contact Form Handler
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('contactForm');
    const messageDiv = document.getElementById('formMessage');
    const submitBtn = form.querySelector('button[type="submit"]');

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
        submitBtn.textContent = 'SENDING...';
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
            submitBtn.textContent = 'Send Message';
        }
    });
});