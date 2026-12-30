// ============================================================================
//  SESSION AUTHENTICATION, SHARED NAVBAR & FOOTER MANAGER (Pure Vanilla JS)
//  File: frontend/js/auth.js
// ============================================================================
//  Replaces React AuthContext, ProtectedRoute, Navbar.js, and Footer.js.
//  - Verifies session via GET /api/auth/me once per page load.
//  - Renders the transparent .cir-tabs floating glass pill navbar & footer.
//  - Polls unread message & notification counts every 20 seconds when signed in.
// ============================================================================

(function () {
    const UCC = (window.UCC = window.UCC || {});
    const { api, icons, renderAvatar, escapeHtml, theme, openLegalModal } = UCC;

    const PUBLIC_LINKS = [
        { href: 'index.html', key: 'home', label: 'Home' },
        { href: 'clubs.html', key: 'clubs', label: 'Clubs' },
        { href: 'projects.html', key: 'projects', label: 'Projects' },
        { href: 'students.html', key: 'students', label: 'Talent' },
        { href: 'feed.html', key: 'feed', label: 'Feed' },
        { href: 'events.html', key: 'events', label: 'Events' },
        { href: 'about.html', key: 'about', label: 'About' },
        { href: 'faq.html', key: 'faq', label: 'FAQ' },
    ];

    let currentUser = null;
    let sessionPromise = null;
    let unreadNotif = 0;
    let unreadMsg = 0;
    let mobileOpen = false;
    let badgeTimer = null;

    function getActivePageKey() {
        const bodyKey = document.body?.dataset?.page;
        if (bodyKey) return bodyKey;
        const file = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
        if (file === '' || file === 'index.html') return 'home';
        if (file.startsWith('club-detail') || file.startsWith('clubs')) return 'clubs';
        if (file.startsWith('projects')) return 'projects';
        if (file.startsWith('students')) return 'students';
        if (file.startsWith('feed')) return 'feed';
        if (file.startsWith('events')) return 'events';
        if (file.startsWith('about')) return 'about';
        if (file.startsWith('faq')) return 'faq';
        return '';
    }

    function getDashboardHref(user) {
        if (!user) return 'login.html';
        if (user.role === 'admin') return 'admin.html';
        if (user.role === 'club_leader') return 'club-dashboard.html';
        return 'dashboard.html';
    }

    async function verifySession() {
        if (sessionPromise) return sessionPromise;
        sessionPromise = (async () => {
            try {
                const data = await api.get('/auth/me');
                currentUser = data.user || null;
            } catch {
                localStorage.removeItem('token');
                currentUser = null;
            }
            renderNavbar();
            startBadgePolling();
            document.dispatchEvent(new CustomEvent('ucc:auth-changed', { detail: { user: currentUser } }));
            return currentUser;
        })();
        return sessionPromise;
    }

    async function refreshUser() {
        sessionPromise = null;
        return verifySession();
    }

    async function login(email, password) {
        const data = await api.post('/auth/login', { email, password });
        if (data.tokens?.accessToken) {
            localStorage.setItem('token', data.tokens.accessToken);
        }
        currentUser = data.user;
        sessionPromise = Promise.resolve(currentUser);
        renderNavbar();
        return currentUser;
    }

    async function register(payload) {
        const data = await api.post('/auth/register', payload);
        if (data.tokens?.accessToken) {
            localStorage.setItem('token', data.tokens.accessToken);
        }
        currentUser = data.user;
        sessionPromise = Promise.resolve(currentUser);
        renderNavbar();
        return currentUser;
    }

    async function logout() {
        try {
            await api.post('/auth/logout');
        } catch {
            // Clear local session regardless
        }
        localStorage.removeItem('token');
        currentUser = null;
        unreadMsg = 0;
        unreadNotif = 0;
        sessionPromise = Promise.resolve(null);
        window.location.href = 'index.html';
    }

    /**
     * Route guard for protected pages (dashboard, club-dashboard, messages, notifications, admin).
     */
    async function requireAuth(allowedRoles = null) {
        const user = await verifySession();
        if (!user) {
            window.location.replace('login.html');
            return null;
        }
        if (Array.isArray(allowedRoles) && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
            window.location.replace('index.html');
            return null;
        }
        return user;
    }

    async function fetchBadges() {
        if (!currentUser) return;
        try {
            const [nRes, mRes] = await Promise.all([
                api.get('/notifications'),
                api.get('/messages/unread-count'),
            ]);
            const nextNotif = nRes.unread_count || nRes.unreadCount || 0;
            const nextMsg = mRes.unread || 0;
            if (nextNotif !== unreadNotif || nextMsg !== unreadMsg) {
                unreadNotif = nextNotif;
                unreadMsg = nextMsg;
                renderNavbar();
            }
        } catch {
            // Non-critical polling failure ignored quietly
        }
    }

    function startBadgePolling() {
        if (badgeTimer) clearInterval(badgeTimer);
        if (!currentUser) return;
        fetchBadges();
        badgeTimer = setInterval(fetchBadges, 20000);
    }

    function renderNavbar() {
        const mount = document.getElementById('site-navbar');
        if (!mount) return;

        const activeKey = getActivePageKey();
        const scrolled = window.scrollY > 36;
        const dashHref = getDashboardHref(currentUser);

        const navTabsHtml = PUBLIC_LINKS.map((item) => {
            const isActive = item.key === activeKey;
            return `
                <input class="cir-tabs__r" type="radio" name="cir-nav-tab" id="nav-${item.key}" ${isActive ? 'checked' : ''} readonly />
                <a href="${item.href}" class="cir-tabs__t ${isActive ? 'active' : ''}">${item.label}</a>
            `;
        }).join('');

        const isLight = theme?.get() === 'light';
        const themeBtnHtml = `
            <button
                type="button"
                data-action="toggle-theme"
                class="am-icon-circle"
                title="${isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}"
                aria-label="${isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}"
            >
                ${isLight ? icons.moon(16) : icons.sun(16)}
            </button>
        `;

        const desktopRightHtml = currentUser
            ? `
                <div class="desktop-nav" style="display:flex;align-items:center;gap:8px;">
                    ${themeBtnHtml}
                    <a href="messages.html" class="am-icon-circle" title="Messages">
                        ${icons.message(17)}
                        ${unreadMsg > 0 ? `<span class="am-badge-count" style="background:#FF5353;">${unreadMsg}</span>` : ''}
                    </a>
                    <a href="notifications.html" class="am-icon-circle" title="Notifications">
                        ${icons.bell(17)}
                        ${unreadNotif > 0 ? `<span class="am-badge-count" style="background:#937AFF;">${unreadNotif}</span>` : ''}
                    </a>
                    <a href="${dashHref}" class="cir-btn cir-btn--primary cir-btn--sm">
                        <span>Dashboard</span>
                    </a>
                    <a href="profile.html" title="${escapeHtml(currentUser.full_name)}">
                        ${renderAvatar(currentUser.avatar_url, currentUser.full_name, 38)}
                    </a>
                    <button type="button" data-action="logout" class="am-icon-circle am-icon-circle--danger" title="Logout">
                        ${icons.logout(16)}
                    </button>
                </div>
            `
            : `
                <div class="desktop-nav" style="display:flex;align-items:center;gap:10px;">
                    ${themeBtnHtml}
                    <a href="login.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Sign In</span></a>
                    <a href="register.html" class="cir-btn cir-btn--primary cir-btn--sm">
                        <span>Join USJ</span>
                        ${icons.arrowUpRight(15)}
                    </a>
                </div>
            `;

        const mobileDrawerHtml = mobileOpen
            ? `
                <div class="am-container" style="margin-top:12px;pointer-events:auto;">
                    <div class="am-glass" style="border-radius:22px;padding:18px;display:flex;flex-direction:column;gap:8px;">
                        ${PUBLIC_LINKS.map((item) => `
                            <a href="${item.href}" class="cir-tabs__t ${item.key === activeKey ? 'active' : ''}" style="justify-content:flex-start;">
                                ${item.label}
                            </a>
                        `).join('')}
                        <div style="height:1px;background:rgba(255,255,255,0.08);margin:6px 0;"></div>
                        <button type="button" data-action="toggle-theme" class="cir-tabs__t" style="justify-content:flex-start;">
                            ${isLight ? icons.moon(15) : icons.sun(15)}
                            <span>${isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}</span>
                        </button>
                        ${currentUser ? `
                            <a href="${dashHref}" class="cir-tabs__t" style="justify-content:flex-start;">Dashboard</a>
                            <a href="messages.html" class="cir-tabs__t" style="justify-content:flex-start;">Messages (${unreadMsg})</a>
                            <a href="notifications.html" class="cir-tabs__t" style="justify-content:flex-start;">Notifications (${unreadNotif})</a>
                            <a href="profile.html" class="cir-tabs__t" style="justify-content:flex-start;">My Profile</a>
                            <button type="button" data-action="logout" class="cir-btn cir-btn--danger cir-btn--sm" style="margin-top:6px;">
                                <span>Sign Out</span>
                            </button>
                        ` : `
                            <div style="display:flex;gap:10px;margin-top:4px;">
                                <a href="login.html" class="cir-btn cir-btn--ghost cir-btn--sm" style="flex:1;"><span>Sign In</span></a>
                                <a href="register.html" class="cir-btn cir-btn--primary cir-btn--sm" style="flex:1;">
                                    <span>Join USJ</span>
                                    ${icons.arrowUpRight(15)}
                                </a>
                            </div>
                        `}
                    </div>
                </div>
            `
            : '';

        mount.className = `am-nav-shell ${scrolled ? 'scrolled' : ''}`;
        mount.innerHTML = `
            <div class="am-container am-nav-inner">
                <a href="index.html" class="am-brand">
                    <img src="images/logo-icon.png" alt="UniTalent logo" class="am-brand__logo" />
                    <span class="am-brand__wordmark">
                        <span>Uni<span style="color:#937AFF;">Talent</span></span>
                        <small class="am-brand__sub">USJ Clubs &amp; Projects</small>
                    </span>
                </a>

                <nav class="cir-tabs desktop-nav" aria-label="Main navigation">
                    ${navTabsHtml}
                </nav>

                <div style="display:flex;align-items:center;gap:10px;">
                    ${desktopRightHtml}
                    <button
                        type="button"
                        class="mobile-only"
                        data-action="toggle-mobile"
                        aria-label="Toggle menu"
                        style="width:42px;height:42px;border-radius:50%;border:1px solid rgba(255,255,255,0.18);background:rgba(11,12,23,0.7);color:#fff;place-items:center;cursor:pointer;"
                    >
                        ${mobileOpen ? icons.close(20) : icons.menu(20)}
                    </button>
                </div>
            </div>
            ${mobileDrawerHtml}
        `;
    }

    function renderFooter() {
        const mount = document.getElementById('site-footer');
        if (!mount) return;
        const year = new Date().getFullYear();

        mount.className = 'am-footer';
        mount.innerHTML = `
            <div class="am-container">
                <div class="am-grid am-grid-4" style="margin-bottom:42px;">
                    <div>
                        <a href="index.html" style="display:inline-flex;align-items:center;gap:12px;font-family:var(--font-secondary);font-weight:800;font-size:20px;color:#fff;margin-bottom:14px;">
                            <img src="images/logo-icon.png" alt="UniTalent logo" class="am-brand__logo" style="width:44px;height:44px;" />
                            <span class="am-brand__wordmark">
                                <span>Uni<span style="color:#937AFF;">Talent</span></span>
                                <small class="am-brand__sub" style="color:#a8a2bc;">USJ Clubs &amp; Projects Hub</small>
                            </span>
                        </a>
                        <p style="color:#9c96b2;font-size:14px;line-height:1.65;">
                            The unified club discovery, skill-based project matching, and student mentorship platform for the University of Sri Jayewardenepura.
                        </p>
                    </div>

                    <div>
                        <h4 style="font-size:15px;margin-bottom:14px;">Platform</h4>
                        <div style="display:flex;flex-direction:column;gap:9px;font-size:14px;color:#a8a2bc;">
                            <a href="clubs.html">Explore Clubs</a>
                            <a href="projects.html">Project Matching</a>
                            <a href="students.html">Talent &amp; Mentors</a>
                            <a href="feed.html">Social Feed &amp; Q&amp;A</a>
                            <a href="events.html">Upcoming Events</a>
                        </div>
                    </div>

                    <div>
                        <h4 style="font-size:15px;margin-bottom:14px;">Resources</h4>
                        <div style="display:flex;flex-direction:column;gap:9px;font-size:14px;color:#a8a2bc;">
                            <a href="about.html">About Platform</a>
                            <a href="faq.html">FAQ &amp; Security</a>
                            <a href="register.html">Create Account</a>
                            <a href="login.html">Sign In</a>
                        </div>
                    </div>

                    <div>
                        <h4 style="font-size:15px;margin-bottom:14px;">Campus &amp; Contact</h4>
                        <div style="display:flex;flex-direction:column;gap:9px;font-size:14px;color:#a8a2bc;">
                            <span style="display:flex;align-items:center;gap:8px;"><span style="color:#937AFF;display:inline-flex;">${icons.mapPin(16)}</span> Gangodawila, Nugegoda, Sri Lanka</span>
                            <span style="display:flex;align-items:center;gap:8px;"><span style="color:#937AFF;display:inline-flex;">${icons.mail(16)}</span> support@sjp.ac.lk</span>
                            <span style="display:flex;align-items:center;gap:8px;"><span style="color:#937AFF;display:inline-flex;">${icons.globe(16)}</span> University of Sri Jayewardenepura</span>
                        </div>
                    </div>
                </div>

                <div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:22px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;font-size:13px;color:#7d7890;">
                    <span>© ${year} UniTalent USJ. All rights reserved.</span>
                    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
                        <a href="#privacy" data-legal="privacy" style="color:#937AFF;">Privacy Policy</a>
                        <span>|</span>
                        <a href="#terms" data-legal="terms" style="color:#937AFF;">Terms of Use</a>
                    </div>
                </div>
            </div>
        `;
    }

    document.addEventListener('DOMContentLoaded', () => {
        renderNavbar();
        renderFooter();
        verifySession();

        // Delegated click handler for navbar actions
        const navMount = document.getElementById('site-navbar');
        if (navMount) {
            navMount.addEventListener('click', (e) => {
                const actionEl = e.target.closest('[data-action]');
                if (!actionEl) return;
                const action = actionEl.dataset.action;
                if (action === 'logout') {
                    e.preventDefault();
                    logout();
                } else if (action === 'toggle-mobile') {
                    e.preventDefault();
                    mobileOpen = !mobileOpen;
                    renderNavbar();
                } else if (action === 'toggle-theme') {
                    e.preventDefault();
                    theme?.toggle();
                }
            });
        }

        // Re-render navbar icon when custom theme event fires
        document.addEventListener('ucc:theme-changed', () => {
            renderNavbar();
        });

        // Footer Privacy Policy & Terms of Use links
        const footerMount = document.getElementById('site-footer');
        if (footerMount) {
            footerMount.addEventListener('click', (e) => {
                const legalLink = e.target.closest('[data-legal]');
                if (!legalLink) return;
                e.preventDefault();
                openLegalModal?.(legalLink.dataset.legal);
            });
        }

        window.addEventListener(
            'scroll',
            () => {
                const shell = document.getElementById('site-navbar');
                if (!shell) return;
                shell.classList.toggle('scrolled', window.scrollY > 36);
            },
            { passive: true }
        );
    });

    UCC.auth = {
        getUser: () => currentUser,
        isAuthenticated: () => Boolean(currentUser),
        getDashboardHref,
        verifySession,
        refreshUser,
        login,
        register,
        logout,
        requireAuth,
        refreshBadges: fetchBadges,
    };
})();
