// ============================================================================
//  ABOUT & CONTACT FORM CONTROLLER (Pure Vanilla JS + Client-Side Validation)
//  File: frontend/js/about.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { api, toast, getErrMsg, validateForm, clearFormErrors } = window.UCC;

    const form = document.getElementById('contact-form');
    const submitBtn = document.getElementById('contact-submit-btn');
    const submitLabel = document.getElementById('contact-submit-label');

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(form, [
            { id: 'contact-name', required: true, minLength: 2, label: 'Your Name' },
            { id: 'contact-email', required: true, email: true, label: 'University Email' },
            { id: 'contact-subject', required: true, minLength: 3, label: 'Subject' },
            { id: 'contact-message', required: true, minLength: 10, label: 'Message' },
        ]);
        if (!ok) return;

        const payload = {
            name: document.getElementById('contact-name').value.trim(),
            email: document.getElementById('contact-email').value.trim(),
            subject: document.getElementById('contact-subject').value.trim(),
            message: document.getElementById('contact-message').value.trim(),
        };

        submitBtn.disabled = true;
        submitLabel.textContent = 'Sending...';
        try {
            await api.post('/contact', payload);
            toast.success('Thank you! Your inquiry has been sent to our campus team.');
            form.reset();
            clearFormErrors(form);
        } catch (err) {
            toast.error(getErrMsg(err));
        } finally {
            submitBtn.disabled = false;
            submitLabel.textContent = 'Send Inquiry';
        }
    });
});
