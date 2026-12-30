// ============================================================================
//  CLUB DETAIL PAGE CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/club-detail.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { api, auth, icons, toast, escapeHtml, resolveAssetUrl, getErrMsg, renderAvatar, renderLoader, formatDateTime } = window.UCC;

    const mount = document.getElementById('club-detail-mount');
    const joinModal = document.getElementById('join-modal');
    const joinModalTitle = document.getElementById('join-modal-title');
    const joinForm = document.getElementById('join-form');
    const preferredTeamInput = document.getElementById('join-preferred-team');
    const joinMsgInput = document.getElementById('join-message');

    const params = new URLSearchParams(window.location.search);
    const clubId = params.get('id');

    let clubData = null;
    let currentTab = 'overview';

    if (!clubId) {
        mount.innerHTML = `<div class="am-card" style="text-align:center;padding:48px;"><h2>No club selected</h2><p style="color:#9c96b2;margin-bottom:18px;">Browse all clubs from the directory.</p><a href="clubs.html" class="cir-btn cir-btn--primary cir-btn--sm"><span>Back to Directory</span></a></div>`;
        return;
    }

    function openJoinModal() {
        if (!clubData?.club) return;
        joinModalTitle.textContent = `Apply to Join ${clubData.club.name}`;
        joinModal.classList.remove('hidden');
    }

    function closeJoinModal() {
        joinModal.classList.add('hidden');
    }

    joinModal.addEventListener('click', (e) => {
        if (e.target === joinModal) closeJoinModal();
    });
    document.getElementById('join-cancel-btn')?.addEventListener('click', closeJoinModal);

    async function submitJoin(message = '', preferred_team = 'General Member') {
        await auth.verifySession();
        if (!auth.isAuthenticated()) {
            toast.error('Please sign in first.');
            window.location.href = 'login.html';
            return;
        }
        try {
            const res = await api.post(`/clubs/${clubData.club.id}/join-request`, { message, preferred_team });
            toast.success(res.message || 'Join request submitted!');
            closeJoinModal();
            joinMsgInput.value = '';
            await loadClub();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    joinForm.addEventListener('submit', (e) => {
        e.preventDefault();
        submitJoin(joinMsgInput.value.trim(), preferredTeamInput.value.trim() || 'General Member');
    });

    function renderTabContent() {
        const { club, committee = [], members = [], events = [], reviews = [] } = clubData;

        if (currentTab === 'overview') {
            const skills = Array.isArray(club.needed_skills) ? club.needed_skills : [];
            return `
                <div class="am-grid am-grid-3">
                    <div class="am-card am-span-2">
                        <h2 style="font-size:22px;margin-bottom:12px;">About ${escapeHtml(club.name)}</h2>
                        <p style="color:#beb8d0;line-height:1.75;">${escapeHtml(club.description)}</p>
                        ${club.mission ? `
                            <div style="margin-top:20px;padding:18px;border-radius:16px;background:rgba(147,122,255,0.09);border:1px solid rgba(147,122,255,0.28);">
                                <strong style="color:#d7ccff;font-size:13px;text-transform:uppercase;letter-spacing:0.05em;">Mission</strong>
                                <p style="margin:6px 0 0;color:#e5e0f4;">${escapeHtml(club.mission)}</p>
                            </div>
                        ` : ''}
                        ${skills.length > 0 ? `
                            <div style="margin-top:22px;">
                                <h3 style="font-size:16px;margin-bottom:10px;">Skills We're Recruiting</h3>
                                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                                    ${skills.map((s) => `<span class="am-chip">${escapeHtml(s)}</span>`).join('')}
                                </div>
                            </div>
                        ` : ''}
                    </div>

                    <div class="am-card" style="display:flex;flex-direction:column;gap:14px;">
                        <h3 style="font-size:18px;margin-bottom:4px;">Club Info &amp; Channels</h3>
                        <div style="display:flex;align-items:center;gap:10px;font-size:14px;color:#bcb5d1;"><span style="color:#937AFF;display:inline-flex;">${icons.layers(16)}</span> <span>${escapeHtml(club.faculty_scope || 'All Faculties')}</span></div>
                        <div style="display:flex;align-items:center;gap:10px;font-size:14px;color:#bcb5d1;"><span style="color:#937AFF;display:inline-flex;">${icons.mapPin(16)}</span> ${escapeHtml(club.location || 'USJ Campus')}</div>
                        <div style="display:flex;align-items:center;gap:10px;font-size:14px;color:#bcb5d1;"><span style="color:#937AFF;display:inline-flex;">${icons.clock(16)}</span> ${escapeHtml(club.meeting_schedule || 'Weekly Meetings')}</div>
                        <div style="display:flex;align-items:center;gap:10px;font-size:14px;color:#bcb5d1;"><span style="color:#937AFF;display:inline-flex;">${icons.mail(16)}</span> ${escapeHtml(club.contact_email || club.leader_email || '')}</div>

                        ${(club.join_form_url || club.social_whatsapp || club.social_instagram || club.social_linkedin || club.social_website) ? `
                            <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:14px;display:flex;flex-direction:column;gap:8px;">
                                <div style="font-size:12px;color:#9c96b2;text-transform:uppercase;letter-spacing:0.05em;font-weight:600;">Official Links &amp; Join Form</div>
                                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                                    ${club.join_form_url ? `<a href="${escapeHtml(club.join_form_url)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--emerald" style="gap:5px;">${icons.externalLink(13)} Join Form</a>` : ''}
                                    ${club.social_whatsapp ? `<a href="${escapeHtml(club.social_whatsapp)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--muted" style="gap:5px;color:#4ade80;">${icons.whatsapp(13)} WhatsApp</a>` : ''}
                                    ${club.social_instagram ? `<a href="${escapeHtml(club.social_instagram)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--muted" style="gap:5px;color:#f472b6;">${icons.instagram(13)} Instagram</a>` : ''}
                                    ${club.social_linkedin ? `<a href="${escapeHtml(club.social_linkedin)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--muted" style="gap:5px;color:#38bdf8;">${icons.linkedin(13)} LinkedIn</a>` : ''}
                                    ${club.social_website ? `<a href="${escapeHtml(club.social_website)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--muted" style="gap:5px;">${icons.globe(13)} Website</a>` : ''}
                                </div>
                            </div>
                        ` : ''}

                        <div style="border-top:1px solid rgba(255,255,255,0.08);padding-top:14px;margin-top:4px;">
                            <div style="font-size:12px;color:#9c96b2;margin-bottom:8px;">Club President / Leader</div>
                            <a href="profile.html?id=${encodeURIComponent(club.leader_id)}" style="display:flex;align-items:center;gap:12px;">
                                ${renderAvatar(club.leader_avatar, club.leader_name, 42)}
                                <div>
                                    <div style="color:#fff;font-weight:600;">${escapeHtml(club.leader_name)}</div>
                                    <div style="font-size:12.5px;color:#937AFF;">View profile →</div>
                                </div>
                            </a>
                        </div>
                    </div>
                </div>
            `;
        }

        if (currentTab === 'committee') {
            if (!committee.length) return `<p style="color:#9c96b2;">No committee members listed yet.</p>`;
            return `
                <div class="am-grid am-grid-3">
                    ${committee.map((cm) => `
                        <div class="am-card am-card-lift">
                            <div style="display:flex;align-items:center;gap:14px;margin-bottom:12px;">
                                ${renderAvatar(cm.avatar_url || cm.linked_avatar, cm.full_name, 52)}
                                <div>
                                    <h3 style="font-size:18px;margin:0;">${escapeHtml(cm.full_name)}</h3>
                                    <span class="am-chip" style="margin-top:4px;">${escapeHtml(cm.role_title)}</span>
                                </div>
                            </div>
                            ${cm.bio ? `<p style="color:#a8a2bc;font-size:14px;margin-bottom:10px;">${escapeHtml(cm.bio)}</p>` : ''}
                            <div style="font-size:12.5px;color:#8f89a5;">
                                ${escapeHtml(cm.department || '')} ${cm.year_of_study ? `• ${escapeHtml(cm.year_of_study)}` : ''}
                            </div>
                            ${cm.email ? `<div style="font-size:12.5px;color:#b4add0;margin-top:4px;">${escapeHtml(cm.email)}</div>` : ''}
                            ${cm.user_id ? `<a href="profile.html?id=${encodeURIComponent(cm.user_id)}" style="display:inline-block;margin-top:10px;color:#937AFF;font-size:13px;font-weight:600;">View Student Profile →</a>` : ''}
                        </div>
                    `).join('')}
                </div>
            `;
        }

        if (currentTab === 'members') {
            return `
                <div class="am-grid am-grid-3">
                    ${members.map((m) => `
                        <a href="profile.html?id=${encodeURIComponent(m.user_id)}" class="am-card am-card-lift" style="display:flex;flex-direction:column;gap:10px;">
                            <div style="display:flex;align-items:center;gap:12px;">
                                ${renderAvatar(m.avatar_url, m.full_name, 46)}
                                <div>
                                    <div style="color:#fff;font-weight:700;">${escapeHtml(m.full_name)}</div>
                                    <div style="font-size:12.5px;color:#937AFF;">${escapeHtml(m.position_title || m.club_role)}</div>
                                </div>
                            </div>
                            <div style="font-size:13px;color:#a29cb8;">${escapeHtml(m.faculty || '')} • ${escapeHtml(m.year_of_study || '')}</div>
                            <div style="display:flex;flex-wrap:wrap;gap:6px;">
                                ${(m.skills || []).slice(0, 3).map((s) => `<span class="am-chip am-chip--muted">${escapeHtml(s)}</span>`).join('')}
                            </div>
                        </a>
                    `).join('')}
                </div>
            `;
        }

        if (currentTab === 'events') {
            if (!events.length) return `<p style="color:#9c96b2;">No upcoming events posted by this club yet.</p>`;
            return `
                <div class="am-grid am-grid-2">
                    ${events.map((ev) => `
                        <div class="am-card am-card-lift">
                            <span class="am-chip" style="margin-bottom:10px;">${escapeHtml(ev.category || 'Workshop')}</span>
                            <h3 style="font-size:20px;margin-bottom:6px;">${escapeHtml(ev.title)}</h3>
                            <p style="color:#a099b6;font-size:14px;">${escapeHtml(ev.description)}</p>
                            <div style="font-size:13px;color:#cfc8e2;display:flex;gap:14px;flex-wrap:wrap;">
                                <span style="display:inline-flex;gap:5px;align-items:center;"><span style="color:#937AFF;display:inline-flex;">${icons.calendar(15)}</span> ${escapeHtml(formatDateTime(ev.event_date))}</span>
                                <span style="display:inline-flex;gap:5px;align-items:center;"><span style="color:#937AFF;display:inline-flex;">${icons.mapPin(15)}</span> ${escapeHtml(ev.location)}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }

        // reviews tab
        return `
            <div class="am-grid am-grid-2">
                <div class="am-card">
                    <h3 style="font-size:20px;margin-bottom:12px;">Share Your Idea or Feedback</h3>
                    <form id="review-form" style="display:flex;flex-direction:column;gap:12px;">
                        <div>
                            <label class="am-field-label" for="rev-rating">Rating (1–5 Stars)</label>
                            <select id="rev-rating" class="am-select">
                                <option value="5">5 Stars</option>
                                <option value="4">4 Stars</option>
                                <option value="3">3 Stars</option>
                                <option value="2">2 Stars</option>
                                <option value="1">1 Star</option>
                            </select>
                        </div>
                        <div>
                            <label class="am-field-label" for="rev-title">Idea Title</label>
                            <input id="rev-title" class="am-input" placeholder="e.g., Monthly JS Study Jam" />
                        </div>
                        <div>
                            <label class="am-field-label" for="rev-comment">Your Thoughts / Idea</label>
                            <textarea id="rev-comment" class="am-textarea" required placeholder="Share your experience or idea for this club..."></textarea>
                        </div>
                        <div>
                            <button type="submit" class="cir-btn cir-btn--primary cir-btn--sm">
                                <span>Post Idea</span>
                                ${icons.arrowUpRight(15)}
                            </button>
                        </div>
                    </form>
                </div>
                <div style="display:flex;flex-direction:column;gap:14px;">
                    ${reviews.length === 0 ? `<p style="color:#9c96b2;">No reviews or ideas yet — be the first to share!</p>` : reviews.map((r) => `
                        <div class="am-card">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                                <div style="display:flex;align-items:center;gap:10px;">
                                    ${renderAvatar(r.avatar_url, r.full_name, 34)}
                                    <div>
                                        <div style="color:#fff;font-weight:600;font-size:14px;">${escapeHtml(r.full_name)}</div>
                                        <div style="font-size:12px;color:#9c96b2;">${escapeHtml(r.faculty || '')}</div>
                                    </div>
                                </div>
                                <span style="color:#facc15;font-size:13px;">${'★'.repeat(Math.max(1, Math.min(5, Number(r.rating || 5))))}</span>
                            </div>
                            ${r.idea_title ? `<div style="color:#d7ccff;font-weight:600;margin-bottom:4px;">${escapeHtml(r.idea_title)}</div>` : ''}
                            <p style="color:#a8a2bc;font-size:14px;margin:0;">${escapeHtml(r.comment)}</p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    function renderPage() {
        if (!clubData?.club) {
            mount.innerHTML = `<h2>Club not found</h2>`;
            return;
        }
        const { club, committee = [], members = [], events = [], reviews = [], userState = {} } = clubData;
        document.title = `${club.name} — UniTalent USJ`;

        const cover = escapeHtml(resolveAssetUrl(club.cover_image_url, 'images/slider/slide-1.jpg'));
        const tabs = [
            ['overview', 'Overview'],
            ['committee', `Committee (${committee.length})`],
            ['members', `Members (${members.length})`],
            ['events', `Events (${events.length})`],
            ['reviews', `Ideas & Reviews (${reviews.length})`],
        ];

        mount.innerHTML = `
            <div class="am-card" style="padding:0;overflow:hidden;margin-bottom:26px;">
                <div style="min-height:260px;position:relative;display:flex;align-items:flex-end;">
                    <img src="${cover}" alt="${escapeHtml(club.name)}" data-fallback="images/usj/usj-entrance.jpg" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(0.55);" />
                    <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,1,14,0.2),rgba(9,10,21,0.98));"></div>
                    <div style="position:relative;z-index:2;width:100%;padding:26px 28px;display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;">
                        <div>
                            <div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
                                <span class="am-chip">${escapeHtml(club.category_name || 'Society')}</span>
                                <span class="am-chip ${club.membership_type === 'open' ? 'am-chip--emerald' : 'am-chip--coral'}">
                                    ${club.membership_type === 'open' ? 'Open Membership' : 'Application Required'}
                                </span>
                                <span class="am-chip am-chip--muted">${icons.users(12)} ${Number(club.member_count || 0)} Members</span>
                                <span class="am-chip am-chip--muted"><span style="color:#facc15;display:inline-flex;">${icons.star(12)}</span> ${Number(club.avg_rating || 0).toFixed(1)}</span>
                            </div>
                            <h1 style="font-size:clamp(1.8rem, 4vw, 2.8rem);font-weight:800;margin:0;">${escapeHtml(club.name)}</h1>
                            <p style="color:#c4bdd6;margin:6px 0 0;">${escapeHtml(club.tagline || '')}</p>
                        </div>

                        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
                            ${userState.canManage ? `<a href="club-dashboard.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Manage Club</span>${icons.arrowUpRight(15)}</a>` : ''}
                            ${!userState.isMember && !userState.hasPendingRequest ? `
                                <button type="button" id="club-join-btn" class="cir-btn cir-btn--primary cir-btn--sm">
                                    <span>${club.membership_type === 'open' ? 'Join Instantly' : 'Apply to Join'}</span>
                                    ${icons.arrowUpRight(15)}
                                </button>
                            ` : ''}
                            ${userState.isMember ? `<span class="am-badge am-badge--emerald">✓ Active Member</span>` : ''}
                            ${userState.hasPendingRequest ? `<span class="am-badge">Request Pending</span>` : ''}
                            <a href="messages.html?to=${encodeURIComponent(club.leader_id)}&club=${encodeURIComponent(club.id)}" class="cir-btn cir-btn--ghost cir-btn--sm">
                                ${icons.message(15)}
                                <span>Contact Club</span>
                            </a>
                            <button
                                type="button"
                                id="club-save-btn"
                                title="Bookmark club"
                                style="width:38px;height:38px;border-radius:50%;background:${userState.isSaved ? '#937AFF' : 'rgba(255,255,255,0.08)'};border:1px solid rgba(255,255,255,0.18);color:#fff;display:grid;place-items:center;cursor:pointer;"
                            >
                                ${icons.bookmark(16)}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div id="club-tabs" class="cir-tabs" style="margin-bottom:24px;overflow-x:auto;max-width:100%;">
                ${tabs.map(([k, label]) => `
                    <button type="button" data-tab="${k}" class="cir-tabs__t ${currentTab === k ? 'active' : ''}">${escapeHtml(label)}</button>
                `).join('')}
            </div>

            <div id="club-tab-body">${renderTabContent()}</div>
        `;

        document.getElementById('club-join-btn')?.addEventListener('click', () => {
            if (club.membership_type === 'open') {
                submitJoin('', 'General Member');
            } else {
                openJoinModal();
            }
        });

        document.getElementById('club-save-btn')?.addEventListener('click', async () => {
            await auth.verifySession();
            if (!auth.isAuthenticated()) {
                toast.error('Please sign in first.');
                window.location.href = 'login.html';
                return;
            }
            try {
                const res = await api.post(`/clubs/${club.id}/save`);
                toast.success(res.message || 'Bookmark updated.');
                loadClub();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });

        document.getElementById('club-tabs')?.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-tab]');
            if (!btn) return;
            currentTab = btn.dataset.tab;
            renderPage();
        });

        document.getElementById('review-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            await auth.verifySession();
            if (!auth.isAuthenticated()) {
                toast.error('Please sign in to share an idea.');
                window.location.href = 'login.html';
                return;
            }
            const rating = Number(document.getElementById('rev-rating').value);
            const idea_title = document.getElementById('rev-title').value.trim();
            const comment = document.getElementById('rev-comment').value.trim();
            try {
                await api.post(`/clubs/${club.id}/reviews`, { rating, idea_title, comment });
                toast.success('Idea / review submitted!');
                loadClub();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });
    }

    async function loadClub() {
        if (!clubData) {
            mount.innerHTML = renderLoader('Loading club details...');
        }
        try {
            clubData = await api.get(`/clubs/${clubId}`);
            renderPage();
        } catch (err) {
            toast.error(getErrMsg(err));
            mount.innerHTML = `<div class="am-card" style="padding:42px;text-align:center;"><h2>Club not found</h2><p style="color:#9c96b2;">${escapeHtml(getErrMsg(err))}</p><a href="clubs.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Back to Clubs</span></a></div>`;
        }
    }

    loadClub();
});
