// ============================================================================
//  HOME PAGE CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/home.js
// ============================================================================
//  - 5-second auto-advancing Hero Photo Slider (pause on hover, progress bar)
//  - Scroll-driven 3D Showcase tilt/scale (replaces Framer Motion useScroll)
//  - Feature cards & SporeCanvas ambient particle engine
//  - Live MySQL stats + Featured USJ Clubs from Express API
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { api, icons, escapeHtml, resolveAssetUrl, observeReveals, initSporeCanvas, getTimeGreeting } = window.UCC;

    // 0. Dynamic Time-of-Day Greeting (CSC 1051 Frontend IV)
    const greetingEl = document.getElementById('hero-greeting');
    if (greetingEl) {
        const updateGreeting = (user) => {
            const firstName = user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ' • USJ Student';
            greetingEl.textContent = `${getTimeGreeting()}${firstName}!`;
        };
        updateGreeting(window.UCC.auth?.getUser());
        document.addEventListener('ucc:auth-changed', (e) => updateGreeting(e.detail?.user));
    }

    // 1. 5-Second Hero Photo Slider
    const SLIDES = [
        {
            badge: 'UniTalent • University of Sri Jayewardenepura',
            title: 'Match Your Talent to Clubs & Real Projects.',
            subtitle: 'Discover official USJ societies and cross-faculty projects matched to your skills, build a standout student profile, and ship together.',
            ctaPrimary: { label: 'Match Projects', href: 'projects.html' },
            ctaSecondary: { label: 'Explore Clubs', href: 'clubs.html' },
        },
        {
            badge: 'Skill-Based Club & Project Matching',
            title: 'Recruit Talent. Build Award-Winning Projects.',
            subtitle: 'Project leads and club leaders filter students by exact skills, post team openings, send targeted invites, and track live team growth.',
            ctaPrimary: { label: 'Browse Talent Pool', href: 'students.html' },
            ctaSecondary: { label: 'Post a Project', href: 'projects.html' },
        },
        {
            badge: 'Arts, Media, Culture & Events',
            title: 'Live Campus Moments, Hackathons & Stages.',
            subtitle: 'Stay ahead of every workshop, concert, photowalk, and inter-university competition with instant one-click RSVP.',
            ctaPrimary: { label: 'View Events', href: 'events.html' },
            ctaSecondary: { label: 'Explore Feed', href: 'feed.html' },
        },
        {
            badge: 'Peer Mentorship & Direct Chat',
            title: 'Learn From Seniors Who Walked the Path.',
            subtitle: 'Message experienced club members directly, ask Q&A questions, share ideas, and grow faster inside J’pura’s community.',
            ctaPrimary: { label: 'Start Networking', href: 'feed.html' },
            ctaSecondary: { label: 'About USJ Hub', href: 'about.html' },
        },
    ];

    const heroEl = document.getElementById('hero-slider');
    const slideEls = Array.from(document.querySelectorAll('#hero-slides-wrap .am-hero__slide'));
    const copyEl = document.getElementById('hero-copy');
    const badgeTextEl = document.getElementById('hero-badge-text');
    const titleEl = document.getElementById('hero-title');
    const subtitleEl = document.getElementById('hero-subtitle');
    const primaryEl = document.getElementById('hero-cta-primary');
    const primaryLabelEl = document.getElementById('hero-cta-primary-label');
    const secondaryEl = document.getElementById('hero-cta-secondary');
    const secondaryLabelEl = document.getElementById('hero-cta-secondary-label');
    const indicatorsEl = document.getElementById('hero-indicators');
    const statusEl = document.getElementById('hero-status');

    // Graceful image fallback binding
    slideEls.forEach((slide) => {
        const img = slide.querySelector('img');
        if (img) {
            img.addEventListener('error', () => {
                if (img.dataset.fallback && img.src !== img.dataset.fallback) {
                    img.src = img.dataset.fallback;
                }
            });
        }
    });

    let activeIndex = 0;
    let paused = false;
    let sliderTimer = null;

    function renderIndicators() {
        if (!indicatorsEl) return;
        indicatorsEl.innerHTML = SLIDES.map((_, i) => {
            const isCurrent = i === activeIndex;
            const innerBar = isCurrent
                ? paused
                    ? '<span style="display:block;width:100%;height:100%;background:#937AFF;"></span>'
                    : '<span class="slider-progress-bar" style="display:block;height:100%;background:linear-gradient(90deg,#937AFF,#FF5353);"></span>'
                : '';
            return `
                <button
                    type="button"
                    data-slide-idx="${i}"
                    aria-label="Go to slide ${i + 1}"
                    style="flex:${isCurrent ? '2.2' : '1'};height:5px;border-radius:999px;border:0;padding:0;overflow:hidden;background:rgba(255,255,255,0.22);cursor:pointer;transition:flex 300ms ease;"
                >${innerBar}</button>
            `;
        }).join('');

        if (statusEl) {
            statusEl.textContent = `0${activeIndex + 1} / 0${SLIDES.length} ${paused ? '• Paused' : '• Auto 5s'}`;
        }
    }

    function updateSlide(nextIdx) {
        activeIndex = (nextIdx + SLIDES.length) % SLIDES.length;
        const current = SLIDES[activeIndex];

        slideEls.forEach((el, idx) => {
            el.classList.toggle('active', idx === activeIndex);
        });

        if (copyEl) {
            copyEl.classList.remove('am-hero__copy-anim');
            void copyEl.offsetWidth; // trigger reflow for smooth entry animation
            copyEl.classList.add('am-hero__copy-anim');
        }

        if (badgeTextEl) badgeTextEl.textContent = current.badge;
        if (titleEl) titleEl.textContent = current.title;
        if (subtitleEl) subtitleEl.textContent = current.subtitle;
        if (primaryEl) primaryEl.href = current.ctaPrimary.href;
        if (primaryLabelEl) primaryLabelEl.textContent = current.ctaPrimary.label;
        if (secondaryEl) secondaryEl.href = current.ctaSecondary.href;
        if (secondaryLabelEl) secondaryLabelEl.textContent = current.ctaSecondary.label;

        renderIndicators();
        restartSliderTimer();
    }

    function restartSliderTimer() {
        if (sliderTimer) clearInterval(sliderTimer);
        if (!paused) {
            sliderTimer = setInterval(() => {
                updateSlide(activeIndex + 1);
            }, 5000);
        }
    }

    document.getElementById('hero-prev')?.addEventListener('click', () => updateSlide(activeIndex - 1));
    document.getElementById('hero-next')?.addEventListener('click', () => updateSlide(activeIndex + 1));
    indicatorsEl?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-slide-idx]');
        if (btn) updateSlide(Number(btn.dataset.slideIdx));
    });

    heroEl?.addEventListener('mouseenter', () => {
        paused = true;
        if (sliderTimer) clearInterval(sliderTimer);
        renderIndicators();
    });
    heroEl?.addEventListener('mouseleave', () => {
        paused = false;
        renderIndicators();
        restartSliderTimer();
    });

    renderIndicators();
    restartSliderTimer();

    // 2. Feature Cards Grid
    const FEATURES = [
        {
            icon: icons.compass(24),
            color: '#937AFF',
            title: 'Club & Project Matching',
            desc: 'Match your exact skills with USJ societies and active student projects — complete with live Skill Match % scores and 1-click team joining.',
        },
        {
            icon: icons.users(24),
            color: '#6E56CF',
            title: 'Verified Student Profiles',
            desc: 'Every student showcases joined USJ societies, leadership roles, project contributions, and skills — visible to peers and society recruiters.',
        },
        {
            icon: icons.target(24),
            color: '#FF5353',
            title: 'Targeted Recruitment',
            desc: 'Club leaders filter student talent by skills, faculty, and academic year to send instant, personalized recruitment invitations.',
        },
        {
            icon: icons.messageSquare(24),
            color: '#38BDF8',
            title: 'Direct Mentorship Chat',
            desc: 'Freshers message senior students and club committees directly to ask questions, share ideas, and grow with confidence.',
        },
        {
            icon: icons.calendar(24),
            color: '#10B981',
            title: 'Events & Live RSVP',
            desc: 'Discover hackathons, workshops, photowalks, and pitch nights across Gangodawila with real-time seat tracking.',
        },
        {
            icon: icons.lock(24),
            color: '#F59E0B',
            title: 'Trusted Campus Security',
            desc: 'Built for peace of mind with encrypted accounts, verified university roles, protected sessions, and safe peer-to-peer messaging.',
        },
    ];

    const featuresGrid = document.getElementById('features-grid');
    if (featuresGrid) {
        featuresGrid.innerHTML = FEATURES.map((f, idx) => `
            <div class="am-card am-card-lift am-reveal" style="transition-delay:${idx * 65}ms;">
                <div style="width:52px;height:52px;border-radius:16px;display:grid;place-items:center;background:${f.color}22;border:1px solid ${f.color}55;color:${f.color};margin-bottom:18px;">
                    ${f.icon}
                </div>
                <h3 style="font-size:20px;margin-bottom:10px;">${escapeHtml(f.title)}</h3>
                <p style="color:#a29cb8;font-size:14.5px;margin:0;">${escapeHtml(f.desc)}</p>
            </div>
        `).join('');
        observeReveals(featuresGrid);
    }

    // 3. Scroll-Driven 3D Showcase Tilt & Scale
    const showcaseSection = document.getElementById('showcase-section');
    const showcaseFrame = document.getElementById('showcase-frame');
    function updateShowcaseScroll() {
        if (!showcaseSection || !showcaseFrame) return;
        const rect = showcaseSection.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const total = vh + rect.height;
        const raw = (vh - rect.top) / total;
        const p = Math.max(0, Math.min(1, raw));

        let rotateX;
        let scale;
        if (p <= 0.45) {
            const t = p / 0.45;
            rotateX = 16 * (1 - t);
            scale = 0.9 + (1.02 - 0.9) * t;
        } else {
            const t = (p - 0.45) / 0.55;
            rotateX = -4 * t;
            scale = 1.02 + (0.96 - 1.02) * t;
        }
        const yShift = p <= 0.5 ? 50 * (1 - p / 0.5) : -30 * ((p - 0.5) / 0.5);
        showcaseFrame.style.transform = `translateY(${yShift.toFixed(1)}px) rotateX(${rotateX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    }
    window.addEventListener('scroll', updateShowcaseScroll, { passive: true });
    updateShowcaseScroll();

    // 4. Final CTA SporeCanvas
    initSporeCanvas(document.getElementById('cta-spore-canvas'), 38);

    // 5. Interactive Live Command Center + Live Stats & Featured Clubs from Node.js / MySQL
    const cmdUrlText = document.getElementById('cmd-url-text');
    const cmdPanelTitle = document.getElementById('cmd-panel-title');
    const cmdPanelSub = document.getElementById('cmd-panel-sub');
    const cmdPanelCta = document.getElementById('cmd-panel-cta');
    const cmdPanelCtaLabel = document.getElementById('cmd-panel-cta-label');
    const cmdPanelContent = document.getElementById('cmd-panel-content');
    const cmdNavBtns = Array.from(document.querySelectorAll('[data-cmd-tab]'));

    let cmdTab = 'projects';
    let cmdData = { projects: [], clubs: [], events: [] };

    function renderCommandCenter() {
        if (!cmdPanelContent) return;

        cmdNavBtns.forEach((btn) => {
            btn.classList.toggle('active', btn.dataset.cmdTab === cmdTab);
        });

        if (cmdTab === 'projects') {
            if (cmdUrlText) cmdUrlText.textContent = 'unitalent.sjp.ac.lk/projects';
            if (cmdPanelTitle) cmdPanelTitle.textContent = 'Active Skill-Matched Projects';
            if (cmdPanelSub) cmdPanelSub.textContent = 'Live USJ student & club project teams currently recruiting';
            if (cmdPanelCta) cmdPanelCta.href = 'projects.html';
            if (cmdPanelCtaLabel) cmdPanelCtaLabel.textContent = 'Open Projects';

            const list = cmdData.projects.slice(0, 3);
            if (!list.length) {
                cmdPanelContent.innerHTML = `<div class="am-cmd-row"><span style="color:#9c96b2;font-size:13.5px;">Loading live projects...</span></div>`;
                return;
            }
            cmdPanelContent.innerHTML = list.map((p) => {
                const pct = Math.min(100, Math.round((Number(p.current_members || 1) / Math.max(1, Number(p.team_size || 4))) * 100));
                const skills = (p.required_skills || []).slice(0, 3);
                return `
                    <a href="projects.html" class="am-cmd-row">
                        <div style="flex:1;min-width:210px;">
                            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                                <strong style="font-size:14.5px;">${escapeHtml(p.title)}</strong>
                                <span class="am-chip am-chip--emerald" style="font-size:11px;padding:2px 8px;">${escapeHtml(p.status === 'recruiting' ? 'Recruiting' : 'In Progress')}</span>
                            </div>
                            <div style="font-size:12.5px;color:#9c96b2;margin-bottom:6px;">${escapeHtml(p.club_name || 'Independent USJ Team')}</div>
                            <div style="display:flex;gap:5px;flex-wrap:wrap;">
                                ${skills.map((s) => `<span class="am-chip am-chip--muted" style="font-size:11px;padding:2px 7px;">${escapeHtml(s)}</span>`).join('')}
                            </div>
                        </div>
                        <div style="min-width:130px;text-align:right;">
                            <div style="font-size:12.5px;font-weight:700;color:#937AFF;margin-bottom:5px;">${Number(p.current_members || 1)} / ${Number(p.team_size || 4)} Teammates</div>
                            <div style="height:5px;border-radius:999px;background:rgba(147,122,255,0.18);overflow:hidden;">
                                <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#937AFF,#10B981);"></div>
                            </div>
                        </div>
                    </a>
                `;
            }).join('');
            return;
        }

        if (cmdTab === 'clubs') {
            if (cmdUrlText) cmdUrlText.textContent = 'unitalent.sjp.ac.lk/clubs';
            if (cmdPanelTitle) cmdPanelTitle.textContent = 'Official USJ Clubs & Societies';
            if (cmdPanelSub) cmdPanelSub.textContent = 'Filter by category, faculty, and direct Join Forms across campus';
            if (cmdPanelCta) cmdPanelCta.href = 'clubs.html';
            if (cmdPanelCtaLabel) cmdPanelCtaLabel.textContent = 'Explore Directory';

            const list = cmdData.clubs.slice(0, 4);
            cmdPanelContent.innerHTML = list.map((c) => `
                <a href="club-detail.html?id=${encodeURIComponent(c.id)}" class="am-cmd-row">
                    <div style="flex:1;min-width:210px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                            <strong style="font-size:14.5px;">${escapeHtml(c.name)}</strong>
                            <span class="am-chip" style="font-size:11px;padding:2px 8px;">${escapeHtml(c.category_name || 'Society')}</span>
                        </div>
                        <div style="font-size:12.5px;color:#9c96b2;">${escapeHtml(c.faculty_scope || 'All Faculties')} • ${escapeHtml((c.location || 'USJ Campus').split(',')[0])}</div>
                    </div>
                    <div style="display:flex;align-items:center;gap:8px;">
                        <span class="am-chip am-chip--muted" style="font-size:11.5px;">${Number(c.member_count || 0)} members</span>
                        <span style="color:#937AFF;font-size:13px;font-weight:700;">View →</span>
                    </div>
                </a>
            `).join('');
            return;
        }

        // events tab
        if (cmdUrlText) cmdUrlText.textContent = 'unitalent.sjp.ac.lk/events';
        if (cmdPanelTitle) cmdPanelTitle.textContent = 'Upcoming Campus Events & Workshops';
        if (cmdPanelSub) cmdPanelSub.textContent = 'Live seat availability and instant 1-click student RSVP';
        if (cmdPanelCta) cmdPanelCta.href = 'events.html';
        if (cmdPanelCtaLabel) cmdPanelCtaLabel.textContent = 'View Calendar';

        const list = cmdData.events.slice(0, 3);
        cmdPanelContent.innerHTML = list.map((ev) => {
            const cap = Math.max(1, Number(ev.capacity || 100));
            const rsvp = Number(ev.rsvp_count || 0);
            const pct = Math.min(100, Math.round((rsvp / cap) * 100));
            const dateStr = ev.event_date ? new Date(ev.event_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBA';
            return `
                <a href="events.html" class="am-cmd-row">
                    <div style="flex:1;min-width:210px;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">
                            <strong style="font-size:14.5px;">${escapeHtml(ev.title)}</strong>
                            <span class="am-chip am-chip--coral" style="font-size:11px;padding:2px 8px;">${escapeHtml(dateStr)}</span>
                        </div>
                        <div style="font-size:12.5px;color:#9c96b2;">${escapeHtml(ev.club_name || 'USJ Society')} • ${escapeHtml(ev.location || 'USJ')}</div>
                    </div>
                    <div style="min-width:130px;text-align:right;">
                        <div style="font-size:12.5px;font-weight:700;color:#10B981;margin-bottom:5px;">${rsvp} / ${cap} RSVPs</div>
                        <div style="height:5px;border-radius:999px;background:rgba(16,185,129,0.18);overflow:hidden;">
                            <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#10B981,#937AFF);"></div>
                        </div>
                    </div>
                </a>
            `;
        }).join('');
    }

    cmdNavBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            cmdTab = btn.dataset.cmdTab;
            renderCommandCenter();
        });
    });

    (async function loadHomeData() {
        try {
            const [stRes, clRes, prRes, evRes] = await Promise.all([
                api.get('/clubs/stats/overview'),
                api.get('/clubs', { featured: 'true', limit: 6 }),
                api.get('/projects', { sort: 'newest' }),
                api.get('/events'),
            ]);

            if (stRes?.stats) {
                const s = stRes.stats;
                const setStat = (id, val, suffix = '+') => {
                    const el = document.getElementById(id);
                    if (el && val !== undefined) el.textContent = `${val}${suffix}`;
                };
                setStat('stat-clubs', s.clubs);
                setStat('stat-projects', s.projects);
                setStat('stat-students', s.students);
                setStat('stat-events', s.events);
                setStat('stat-memberships', s.memberships);

                setStat('cmd-kpi-clubs', s.clubs, '');
                setStat('cmd-kpi-projects', s.projects, '');
                setStat('cmd-kpi-students', s.students, '');
                setStat('cmd-kpi-events', s.events, '');
                setStat('cmd-badge-clubs', s.clubs, '');
                setStat('cmd-badge-projects', s.projects, '');
                setStat('cmd-badge-events', s.events, '');
            }

            cmdData.projects = prRes?.projects || [];
            cmdData.clubs = clRes?.clubs || [];
            cmdData.events = evRes?.events || [];
            renderCommandCenter();

            const featured = (clRes?.clubs || []).slice(0, 3);
            const section = document.getElementById('featured-clubs-section');
            const grid = document.getElementById('featured-clubs-grid');
            if (featured.length > 0 && section && grid) {
                section.classList.remove('hidden');
                grid.innerHTML = featured.map((club, idx) => {
                    const cover = escapeHtml(resolveAssetUrl(club.cover_image_url, `images/slider/slide-${(idx % 4) + 1}.jpg`));
                    const summary = club.tagline || (club.description ? club.description.slice(0, 100) : '');
                    return `
                        <div class="am-card am-card-lift am-reveal" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
                            <div style="height:180px;position:relative;overflow:hidden;">
                                <img src="${cover}" alt="${escapeHtml(club.name)}" data-fallback="images/usj/usj-entrance.jpg" style="width:100%;height:100%;object-fit:cover;" />
                                <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 30%,rgba(9,10,21,0.95) 100%);"></div>
                                <span class="am-chip" style="position:absolute;top:14px;left:14px;backdrop-filter:blur(8px);background:rgba(11,12,23,0.78);color:#e9e1ff;border-color:rgba(147,122,255,0.45);">${escapeHtml(club.category_name || 'Society')}</span>
                            </div>
                            <div style="padding:22px;flex:1;display:flex;flex-direction:column;">
                                <h3 style="font-size:19px;margin-bottom:8px;">${escapeHtml(club.name)}</h3>
                                <p style="color:#9c96b2;font-size:14px;margin-bottom:16px;flex:1;">${escapeHtml(summary)}</p>
                                <div style="display:flex;justify-content:space-between;align-items:center;">
                                    <span style="font-size:13px;color:#cbc4dc;font-weight:600;">${Number(club.member_count || 0)} members</span>
                                    <a href="club-detail.html?id=${encodeURIComponent(club.id)}" class="cir-btn cir-btn--primary cir-btn--sm">
                                        <span>Explore</span>
                                        ${icons.arrowUpRight(15)}
                                    </a>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('');
                observeReveals(grid);
            }
        } catch {
            // Keep graceful default stats when backend is offline
        }
    })();
});
