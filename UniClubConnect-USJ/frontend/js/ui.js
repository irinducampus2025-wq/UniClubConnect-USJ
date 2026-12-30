// ============================================================================
//  SHARED UI PRIMITIVES, SVG ICONS, TOASTS & ANIMATIONS (Pure Vanilla JS)
//  File: frontend/js/ui.js
// ============================================================================

(function () {
    const UCC = (window.UCC = window.UCC || {});
    const { escapeHtml, resolveAssetUrl } = UCC;

    // Feather-style crisp inline SVG icons (replaces react-icons with zero dependencies)
    function svgWrap(inner, size = 18, cls = '') {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${cls}" aria-hidden="true">${inner}</svg>`;
    }

    const ICONS = {
        arrowUpRight: (s = 16, c = 'cir-btn__arrow') => svgWrap('<line x1="7" y1="17" x2="17" y2="7"></line><polyline points="7 7 17 7 17 17"></polyline>', s, c),
        search: (s = 16, c = '') => svgWrap('<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>', s, c),
        bell: (s = 17, c = '') => svgWrap('<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path>', s, c),
        message: (s = 17, c = '') => svgWrap('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>', s, c),
        messageSquare: (s = 16, c = '') => svgWrap('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>', s, c),
        logout: (s = 16, c = '') => svgWrap('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line>', s, c),
        menu: (s = 20, c = '') => svgWrap('<line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line>', s, c),
        close: (s = 20, c = '') => svgWrap('<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>', s, c),
        chevronLeft: (s = 18, c = '') => svgWrap('<polyline points="15 18 9 12 15 6"></polyline>', s, c),
        chevronRight: (s = 18, c = '') => svgWrap('<polyline points="9 18 15 12 9 6"></polyline>', s, c),
        chevronDown: (s = 20, c = '') => svgWrap('<polyline points="6 9 12 15 18 9"></polyline>', s, c),
        compass: (s = 24, c = '') => svgWrap('<circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>', s, c),
        users: (s = 18, c = '') => svgWrap('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path>', s, c),
        target: (s = 24, c = '') => svgWrap('<circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>', s, c),
        calendar: (s = 16, c = '') => svgWrap('<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>', s, c),
        lock: (s = 24, c = '') => svgWrap('<rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>', s, c),
        layers: (s = 24, c = '') => svgWrap('<polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>', s, c),
        shield: (s = 24, c = '') => svgWrap('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>', s, c),
        database: (s = 24, c = '') => svgWrap('<ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"></path>', s, c),
        send: (s = 16, c = '') => svgWrap('<line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>', s, c),
        bookmark: (s = 15, c = '') => svgWrap('<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path>', s, c),
        mapPin: (s = 15, c = '') => svgWrap('<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle>', s, c),
        star: (s = 14, c = '') => svgWrap('<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>', s, c),
        clock: (s = 16, c = '') => svgWrap('<circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>', s, c),
        mail: (s = 16, c = '') => svgWrap('<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline>', s, c),
        github: (s = 16, c = '') => svgWrap('<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path>', s, c),
        edit: (s = 15, c = '') => svgWrap('<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>', s, c),
        userPlus: (s = 15, c = '') => svgWrap('<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="20" y1="8" x2="20" y2="14"></line><line x1="23" y1="11" x2="17" y2="11"></line>', s, c),
        heart: (s = 15, c = '') => svgWrap('<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>', s, c),
        trash: (s = 15, c = '') => svgWrap('<polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>', s, c),
        check: (s = 15, c = '') => svgWrap('<polyline points="20 6 9 17 4 12"></polyline>', s, c),
        checkCircle: (s = 15, c = '') => svgWrap('<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline>', s, c),
        plus: (s = 15, c = '') => svgWrap('<line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line>', s, c),
        sun: (s = 16, c = '') => svgWrap('<circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>', s, c),
        moon: (s = 16, c = '') => svgWrap('<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>', s, c),
        instagram: (s = 15, c = '') => svgWrap('<rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>', s, c),
        linkedin: (s = 15, c = '') => svgWrap('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle>', s, c),
        whatsapp: (s = 15, c = '') => svgWrap('<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path>', s, c),
        globe: (s = 15, c = '') => svgWrap('<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>', s, c),
        externalLink: (s = 14, c = '') => svgWrap('<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line>', s, c),
    };

    // Toast notification manager
    let toastStack = null;
    function getToastStack() {
        if (!toastStack) {
            toastStack = document.createElement('div');
            toastStack.className = 'am-toast-stack';
            toastStack.setAttribute('aria-live', 'polite');
            document.body.appendChild(toastStack);
        }
        return toastStack;
    }

    function showToast(message, type = 'info', duration = 3400) {
        const stack = getToastStack();
        const el = document.createElement('div');
        el.className = `am-toast am-toast--${type}`;
        el.innerHTML = `<span class="am-toast__dot"></span><span>${escapeHtml(message)}</span>`;
        stack.appendChild(el);

        setTimeout(() => {
            el.classList.add('hiding');
            setTimeout(() => el.remove(), 220);
        }, duration);
    }

    const toast = {
        success: (msg) => showToast(msg, 'success'),
        error: (msg) => showToast(msg, 'error', 4200),
        info: (msg) => showToast(msg, 'info'),
    };

    /**
     * Avatar HTML generator (photo or violet-indigo initials circle).
     */
    function renderAvatar(src, name = 'U', size = 44) {
        const safeName = String(name || 'U');
        const initials = safeName
            .split(' ')
            .map((n) => n[0])
            .filter(Boolean)
            .slice(0, 2)
            .join('')
            .toUpperCase() || 'U';

        if (src) {
            const imgUrl = escapeHtml(resolveAssetUrl(src));
            return `<img src="${imgUrl}" alt="${escapeHtml(safeName)}" style="width:${size}px;height:${size}px;border-radius:50%;object-fit:cover;border:2px solid rgba(147,122,255,0.45);flex-shrink:0;" />`;
        }

        const fontSize = Math.max(12, Math.round(size * 0.36));
        return `<div style="width:${size}px;height:${size}px;border-radius:50%;background:linear-gradient(135deg,#937AFF 0%,#4D36D0 100%);color:#fff;display:grid;place-items:center;font-family:var(--font-secondary);font-weight:700;font-size:${fontSize}px;border:2px solid rgba(255,255,255,0.18);flex-shrink:0;">${escapeHtml(initials)}</div>`;
    }

    function renderRoleBadge(role) {
        const map = {
            admin: { label: 'Admin', cls: 'am-chip am-chip--coral' },
            club_leader: { label: 'Club Leader', cls: 'am-chip' },
            student: { label: 'Student', cls: 'am-chip am-chip--emerald' },
        };
        const info = map[role] || map.student;
        return `<span class="${info.cls}">${info.label}</span>`;
    }

    function renderLoader(text = 'Loading...') {
        return `
            <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:72px 24px;gap:14px;">
                <div class="am-spinner"></div>
                <span style="color:#9f99b8;font-size:14px;">${escapeHtml(text)}</span>
            </div>
        `;
    }

    function renderEmptyState(title, subtitle = '', actionHtml = '') {
        return `
            <div class="am-card" style="text-align:center;padding:56px 28px;">
                <h3 style="font-size:20px;margin-bottom:8px;">${escapeHtml(title)}</h3>
                ${subtitle ? `<p style="color:#9c96b2;max-width:460px;margin:0 auto 20px;">${escapeHtml(subtitle)}</p>` : ''}
                ${actionHtml}
            </div>
        `;
    }

    function formatDate(dateString) {
        if (!dateString) return 'N/A';
        const d = new Date(dateString);
        if (Number.isNaN(d.getTime())) return 'N/A';
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function formatDateTime(dateString) {
        if (!dateString) return 'N/A';
        const d = new Date(dateString);
        if (Number.isNaN(d.getTime())) return 'N/A';
        return d.toLocaleString();
    }

    /**
     * Bind Ctrl+K / Cmd+K shortcut to focus the page's .cir-search__field input.
     */
    function initCtrlKSearch() {
        window.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                const field = document.querySelector('.cir-search__field');
                if (field) {
                    e.preventDefault();
                    field.focus();
                }
            }
        });
    }

    /**
     * IntersectionObserver scroll-reveal animation engine (replaces Framer Motion whileInView).
     */
    let revealObserver = null;
    function observeReveals(root = document) {
        const items = root.querySelectorAll('.am-reveal:not(.is-visible)');
        if (!items.length) return;

        if (!('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }

        if (!revealObserver) {
            revealObserver = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add('is-visible');
                            revealObserver.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.16 }
            );
        }

        items.forEach((el) => revealObserver.observe(el));
    }

    /**
     * Automark SporeCanvas ambient floating violet/coral particle background.
     */
    function initSporeCanvas(canvas, count = 38) {
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const resize = () => {
            canvas.width = canvas.parentElement?.offsetWidth || window.innerWidth;
            canvas.height = canvas.parentElement?.offsetHeight || 500;
        };
        resize();
        window.addEventListener('resize', resize);

        const particles = Array.from({ length: count }, () => ({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 2 + 0.6,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -Math.random() * 0.35 - 0.1,
            alpha: Math.random() * 0.55 + 0.18,
            hue: Math.random() > 0.2 ? '147, 122, 255' : '255, 83, 83',
        }));

        function render() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            for (const p of particles) {
                p.x += p.vx;
                p.y += p.vy;
                if (p.y < -10) {
                    p.y = canvas.height + 10;
                    p.x = Math.random() * canvas.width;
                }
                if (p.x < -10) p.x = canvas.width + 10;
                if (p.x > canvas.width + 10) p.x = -10;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
                ctx.fill();
            }
            requestAnimationFrame(render);
        }
        render();
    }

    /**
     * Dynamic Time-of-Day Greeting using Date() (CSC 1051 Frontend IV).
     */
    function getTimeGreeting() {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 18) return 'Good Afternoon';
        return 'Good Evening';
    }

    /**
     * Dark / Light Mode Theme Manager with JavaScript CustomEvent (Frontend IV & V).
     */
    const theme = {
        get: () => (document.body.classList.contains('light-mode') ? 'light' : 'dark'),
        apply(mode) {
            const isLight = mode === 'light';
            document.body.classList.toggle('light-mode', isLight);
            localStorage.setItem('ucc_theme', isLight ? 'light' : 'dark');
            // Dispatch CustomEvent so components (navbar, charts, etc.) stay decoupled
            document.dispatchEvent(
                new CustomEvent('ucc:theme-changed', {
                    detail: { theme: isLight ? 'light' : 'dark' },
                })
            );
        },
        toggle() {
            const next = theme.get() === 'dark' ? 'light' : 'dark';
            theme.apply(next);
            return next;
        },
        init() {
            const saved = localStorage.getItem('ucc_theme');
            if (saved === 'light') {
                document.body.classList.add('light-mode');
            }
        },
    };

    /**
     * Client-Side JavaScript Form Validation Engine (Guideline Section 4.1).
     * rules: [{ id, required, minLength, maxLength, email, passwordStrength, url, min, label }]
     */
    function clearFormErrors(formEl) {
        if (!formEl) return;
        formEl.querySelectorAll('.am-field-error').forEach((el) => el.remove());
        formEl.querySelectorAll('.is-invalid, .is-valid').forEach((el) => {
            el.classList.remove('is-invalid', 'is-valid');
        });
    }

    function setFieldError(inputEl, message) {
        if (!inputEl) return;
        inputEl.classList.add('is-invalid');
        inputEl.classList.remove('is-valid');
        const next = inputEl.parentElement?.querySelector('.am-field-error');
        if (next) next.remove();
        const errSpan = document.createElement('span');
        errSpan.className = 'am-field-error';
        errSpan.textContent = message;
        inputEl.insertAdjacentElement('afterend', errSpan);
    }

    function validateForm(formEl, rules = []) {
        clearFormErrors(formEl);
        let valid = true;
        let firstInvalid = null;

        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const urlPattern = /^https?:\/\/.+/i;

        for (const rule of rules) {
            const inputEl = rule.el || (rule.id ? document.getElementById(rule.id) : null);
            if (!inputEl) continue;
            const raw = String(inputEl.value ?? '');
            const val = raw.trim();
            const label = rule.label || 'This field';
            let errorMsg = '';

            if (rule.required && !val) {
                errorMsg = `${label} is required.`;
            } else if (val && rule.minLength && val.length < rule.minLength) {
                errorMsg = `${label} must be at least ${rule.minLength} characters.`;
            } else if (val && rule.maxLength && val.length > rule.maxLength) {
                errorMsg = `${label} must be at most ${rule.maxLength} characters.`;
            } else if (val && rule.email && !emailPattern.test(val)) {
                errorMsg = `Please enter a valid email address.`;
            } else if (val && rule.passwordStrength && (!/[A-Za-z]/.test(val) || !/\d/.test(val))) {
                errorMsg = `Password must contain at least one letter and one number.`;
            } else if (val && rule.url && !urlPattern.test(val)) {
                errorMsg = `${label} must start with http:// or https://.`;
            } else if (val && rule.min !== undefined && Number(val) < rule.min) {
                errorMsg = `${label} must be at least ${rule.min}.`;
            }

            if (errorMsg) {
                valid = false;
                setFieldError(inputEl, errorMsg);
                if (!firstInvalid) firstInvalid = inputEl;
            } else if (val) {
                inputEl.classList.add('is-valid');
            }
        }

        if (firstInvalid) {
            firstInvalid.focus();
        }
        return valid;
    }

    /**
     * Privacy Policy & Terms of Use Modal (CSC 1051 Frontend III Footer Requirement).
     */
    function openLegalModal(kind = 'privacy') {
        document.getElementById('ucc-legal-modal')?.remove();
        const isPrivacy = kind === 'privacy';
        const title = isPrivacy ? 'Privacy Policy — UniTalent USJ' : 'Terms of Use — UniTalent USJ';
        const bodyHtml = isPrivacy
            ? `
                <p>UniTalent USJ is a University of Sri Jayewardenepura community platform built to connect students with official campus clubs, skill-matched projects, events, and peer mentors.</p>
                <ul style="padding-left:20px;line-height:1.75;color:#bcb5d1;">
                  <li><strong>Account Protection:</strong> Passwords are encrypted securely and are never stored or shared in plaintext.</li>
                  <li><strong>Safe Sessions:</strong> Signed, secure authentication protects your dashboard, join requests, and direct mentorship messages.</li>
                  <li><strong>Campus Privacy:</strong> Your profile details, skills, and society memberships are used solely for club discovery, project matching, and campus collaboration within USJ.</li>
                </ul>
            `
            : `
                <p>By registering on UniTalent USJ, students and club leaders agree to use this platform responsibly within the University of Sri Jayewardenepura community:</p>
                <ul style="padding-left:20px;line-height:1.75;color:#bcb5d1;">
                  <li>Provide accurate faculty, department, and club leadership details.</li>
                  <li>Keep discussions, Q&amp;A threads, and direct mentorship messages respectful and constructive.</li>
                  <li>Club leaders are responsible for reviewing join requests and keeping committee rosters and events up to date.</li>
                </ul>
            `;

        const backdrop = document.createElement('div');
        backdrop.id = 'ucc-legal-modal';
        backdrop.className = 'am-modal-backdrop';
        backdrop.innerHTML = `
            <div class="am-modal">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;">
                    <h2 style="font-size:21px;margin:0;">${escapeHtml(title)}</h2>
                    <button type="button" data-close-legal class="am-icon-circle" aria-label="Close">${ICONS.close(18)}</button>
                </div>
                <div style="font-size:14.5px;color:#cbc4dc;line-height:1.7;">${bodyHtml}</div>
                <div style="display:flex;justify-content:flex-end;margin-top:20px;">
                    <button type="button" data-close-legal class="cir-btn cir-btn--primary cir-btn--sm"><span>Close</span></button>
                </div>
            </div>
        `;
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.closest('[data-close-legal]')) {
                backdrop.remove();
            }
        });
        document.body.appendChild(backdrop);
    }

    document.addEventListener('DOMContentLoaded', () => {
        theme.init();
        initCtrlKSearch();
        observeReveals();

        // Clear inline field validation message as user types
        document.addEventListener('input', (e) => {
            const el = e.target;
            if (el && el.classList && el.classList.contains('is-invalid')) {
                el.classList.remove('is-invalid');
                const err = el.parentElement?.querySelector('.am-field-error');
                if (err) err.remove();
            }
        });
    });

    // CSP-safe global image fallback handler (replaces inline onerror attributes)
    window.addEventListener(
        'error',
        (e) => {
            const target = e.target;
            if (
                target &&
                target.tagName === 'IMG' &&
                target.dataset &&
                target.dataset.fallback &&
                !target.dataset.fallbackApplied
            ) {
                target.dataset.fallbackApplied = '1';
                target.src = target.dataset.fallback;
            }
        },
        true
    );

    UCC.icons = ICONS;
    UCC.toast = toast;
    UCC.renderAvatar = renderAvatar;
    UCC.renderRoleBadge = renderRoleBadge;
    UCC.renderLoader = renderLoader;
    UCC.renderEmptyState = renderEmptyState;
    UCC.formatDate = formatDate;
    UCC.formatDateTime = formatDateTime;
    UCC.observeReveals = observeReveals;
    UCC.initSporeCanvas = initSporeCanvas;
    UCC.getTimeGreeting = getTimeGreeting;
    UCC.theme = theme;
    UCC.validateForm = validateForm;
    UCC.clearFormErrors = clearFormErrors;
    UCC.openLegalModal = openLegalModal;
})();
