// ============================================================================
//  LOGIN & REGISTER PAGES CONTROLLER (Pure Vanilla JS + Client-Side Validation)
//  File: frontend/js/auth-pages.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { auth, toast, escapeHtml, getErrMsg, validateForm, clearFormErrors } = window.UCC;

    // 1. Login Page
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        const emailInput = document.getElementById('login-email');
        const passwordInput = document.getElementById('login-password');
        const submitBtn = document.getElementById('login-submit-btn');
        const submitLabel = document.getElementById('login-submit-label');

        document.getElementById('demo-chips')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-demo-email]');
            if (!btn) return;
            clearFormErrors(loginForm);
            emailInput.value = btn.dataset.demoEmail;
            passwordInput.value = 'Password123!';
        });

        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ok = validateForm(loginForm, [
                { id: 'login-email', required: true, email: true, label: 'University Email' },
                { id: 'login-password', required: true, minLength: 6, label: 'Password' },
            ]);
            if (!ok) return;

            submitBtn.disabled = true;
            submitLabel.textContent = 'Signing in...';
            try {
                const user = await auth.login(emailInput.value.trim(), passwordInput.value);
                toast.success(`Welcome back, ${user.full_name}!`);
                setTimeout(() => {
                    window.location.href = auth.getDashboardHref(user);
                }, 350);
            } catch (err) {
                toast.error(getErrMsg(err, 'Invalid email or password.'));
                submitBtn.disabled = false;
                submitLabel.textContent = 'Sign In Securely';
            }
        });
    }

    // 2. Register Page
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        const SKILL_OPTIONS = ['JavaScript', 'HTML/CSS', 'Bootstrap', 'Node.js', 'MySQL', 'Python', 'UI/UX', 'Robotics', 'Photography', 'Marketing', 'Public Speaking', 'Leadership'];
        const roleInput = document.getElementById('reg-role');
        const roleTabs = document.getElementById('reg-role-tabs');
        const skillsGrid = document.getElementById('reg-skills-grid');
        const submitBtn = document.getElementById('reg-submit-btn');
        const submitLabel = document.getElementById('reg-submit-label');

        skillsGrid.innerHTML = SKILL_OPTIONS.map((sk) => `
            <label class="cir-check">
                <input type="checkbox" name="skill" value="${escapeHtml(sk)}" />
                <span class="cir-check__box"></span>
                <span class="cir-check__label">${escapeHtml(sk)}</span>
            </label>
        `).join('');

        roleTabs?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-role]');
            if (!btn) return;
            roleInput.value = btn.dataset.role;
            roleTabs.querySelectorAll('[data-role]').forEach((el) => {
                el.classList.toggle('active', el.dataset.role === roleInput.value);
            });
        });

        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ok = validateForm(registerForm, [
                { id: 'reg-name', required: true, minLength: 2, maxLength: 100, label: 'Full Name' },
                { id: 'reg-email', required: true, email: true, label: 'University Email' },
                { id: 'reg-password', required: true, minLength: 8, passwordStrength: true, label: 'Password' },
            ]);
            if (!ok) return;

            const selectedSkills = Array.from(skillsGrid.querySelectorAll('input[name="skill"]:checked')).map((el) => el.value);
            const payload = {
                full_name: document.getElementById('reg-name').value.trim(),
                email: document.getElementById('reg-email').value.trim(),
                password: document.getElementById('reg-password').value,
                role: roleInput.value,
                faculty: document.getElementById('reg-faculty').value,
                department: document.getElementById('reg-department').value.trim(),
                year_of_study: document.getElementById('reg-year').value,
                student_index: document.getElementById('reg-index').value.trim(),
                skills: selectedSkills,
            };

            submitBtn.disabled = true;
            submitLabel.textContent = 'Creating Account...';
            try {
                const user = await auth.register(payload);
                toast.success('Account created! Welcome to UniTalent USJ.');
                setTimeout(() => {
                    window.location.href = auth.getDashboardHref(user);
                }, 400);
            } catch (err) {
                toast.error(getErrMsg(err));
                submitBtn.disabled = false;
                submitLabel.textContent = 'Create Account';
            }
        });
    }
});
