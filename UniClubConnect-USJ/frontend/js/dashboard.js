// ============================================================================
//  STUDENT DASHBOARD CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/dashboard.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderLoader } = window.UCC;

    const mount = document.getElementById('dashboard-mount');
    mount.innerHTML = renderLoader('Loading your student hub...');

    const user = await auth.requireAuth();
    if (!user) return;

    let memberships = [];
    let requests = [];
    let invitations = [];
    let savedClubs = [];

    function render() {
        const pendingInvites = invitations.filter((i) => i.status === 'pending');
        const pendingReqs = requests.filter((r) => r.status === 'pending');

        mount.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;margin-bottom:30px;">
                <div>
                    <div class="am-badge am-badge--emerald" style="margin-bottom:10px;">Student Dashboard</div>
                    <h1 style="font-size:clamp(1.9rem, 3.8vw, 2.8rem);font-weight:800;margin:0;">
                        Welcome, <span class="hasHighlight">${escapeHtml(user.full_name)}</span>
                    </h1>
                    <p style="color:#9c96b2;margin-top:6px;">${escapeHtml(user.faculty || '')} • ${escapeHtml(user.year_of_study || '')}</p>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <a href="projects.html" class="cir-btn cir-btn--primary cir-btn--sm"><span>Match Projects</span>${icons.arrowUpRight(15)}</a>
                    <a href="clubs.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Explore Clubs</span></a>
                    <a href="messages.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Open Chat</span></a>
                    <a href="profile.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>My Profile</span></a>
                </div>
            </div>

            <!-- Stat Cards -->
            <div class="am-grid am-grid-4" style="margin-bottom:28px;">
                <div class="am-card am-card-lift" style="padding:22px;">
                    <div style="font-size:34px;font-weight:800;font-family:var(--font-secondary);color:#937AFF;">${memberships.length}</div>
                    <div style="font-size:13.5px;color:#a8a2bc;">Joined Clubs</div>
                </div>
                <div class="am-card am-card-lift" style="padding:22px;">
                    <div style="font-size:34px;font-weight:800;font-family:var(--font-secondary);color:#FF5353;">${pendingInvites.length}</div>
                    <div style="font-size:13.5px;color:#a8a2bc;">Pending Invites</div>
                </div>
                <div class="am-card am-card-lift" style="padding:22px;">
                    <div style="font-size:34px;font-weight:800;font-family:var(--font-secondary);color:#38BDF8;">${pendingReqs.length}</div>
                    <div style="font-size:13.5px;color:#a8a2bc;">Join Requests</div>
                </div>
                <div class="am-card am-card-lift" style="padding:22px;">
                    <div style="font-size:34px;font-weight:800;font-family:var(--font-secondary);color:#10B981;">${savedClubs.length}</div>
                    <div style="font-size:13.5px;color:#a8a2bc;">Saved Clubs</div>
                </div>
            </div>

            ${pendingInvites.length > 0 ? `
                <div class="am-card" style="margin-bottom:24px;border-color:rgba(147,122,255,0.45);">
                    <h2 style="font-size:21px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
                        <span style="color:#937AFF;display:inline-flex;">${icons.mail(19)}</span>
                        Incoming Club Invitations (${pendingInvites.length})
                    </h2>
                    <div style="display:flex;flex-direction:column;gap:12px;">
                        ${pendingInvites.map((inv) => `
                            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;padding:16px;border-radius:16px;background:rgba(147,122,255,0.08);border:1px solid rgba(147,122,255,0.28);">
                                <div>
                                    <div style="color:#fff;font-weight:700;font-size:16px;">
                                        ${escapeHtml(inv.club_name)} <span class="am-chip" style="margin-left:8px;">${escapeHtml(inv.suggested_role || 'Member')}</span>
                                    </div>
                                    <div style="font-size:13.5px;color:#cbc4dc;margin-top:4px;">"${escapeHtml(inv.message || 'You have been invited to join our society!')}"</div>
                                    <div style="font-size:12px;color:#9c96b2;margin-top:4px;">Invited by ${escapeHtml(inv.invited_by_name || 'Club Leader')}</div>
                                </div>
                                <div style="display:flex;gap:8px;">
                                    <button type="button" data-inv-id="${inv.id}" data-inv-action="accept" class="cir-btn cir-btn--primary cir-btn--sm">
                                        ${icons.check(14)} <span>Accept</span>
                                    </button>
                                    <button type="button" data-inv-id="${inv.id}" data-inv-action="decline" class="cir-btn cir-btn--danger cir-btn--sm">
                                        ${icons.close(14)} <span>Decline</span>
                                    </button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            <div class="am-grid am-grid-2">
                <!-- My Joined Clubs -->
                <div class="am-card">
                    <h2 style="font-size:20px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
                        <span style="color:#937AFF;display:inline-flex;">${icons.users(18)}</span>
                        My Clubs &amp; Societies
                    </h2>
                    ${memberships.length === 0 ? `
                        <p style="color:#9c96b2;">You haven't joined any clubs yet. <a href="clubs.html" style="color:#937AFF;">Browse clubs →</a></p>
                    ` : `
                        <div style="display:flex;flex-direction:column;gap:12px;">
                            ${memberships.map((m) => `
                                <div style="padding:14px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);display:flex;justify-content:space-between;align-items:center;gap:10px;">
                                    <div>
                                        <a href="club-detail.html?id=${encodeURIComponent(m.club_id)}" style="color:#fff;font-weight:700;">${escapeHtml(m.club_name)}</a>
                                        <div style="font-size:12.5px;color:#937AFF;">${escapeHtml(m.position_title || m.club_role)} • ${Number(m.member_count || 0)} members</div>
                                    </div>
                                    ${m.club_role !== 'leader' ? `
                                        <button type="button" data-leave-club="${m.club_id}" data-leave-name="${escapeHtml(m.club_name)}" class="am-chip am-chip--coral" style="cursor:pointer;">Leave</button>
                                    ` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>

                <!-- Application Status & Saved Clubs -->
                <div style="display:flex;flex-direction:column;gap:22px;">
                    <div class="am-card">
                        <h2 style="font-size:20px;margin-bottom:14px;">Application Status</h2>
                        ${requests.length === 0 ? `<p style="color:#9c96b2;margin:0;">No applications submitted yet.</p>` : `
                            <div style="display:flex;flex-direction:column;gap:10px;">
                                ${requests.map((r) => `
                                    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;border-radius:12px;background:rgba(255,255,255,0.03);">
                                        <div>
                                            <div style="color:#fff;font-weight:600;font-size:14.5px;">${escapeHtml(r.club_name)}</div>
                                            <div style="font-size:12px;color:#9c96b2;">${escapeHtml(r.preferred_team || 'General Member')}</div>
                                        </div>
                                        <span class="am-chip ${r.status === 'approved' ? 'am-chip--emerald' : r.status === 'rejected' ? 'am-chip--coral' : ''}">${escapeHtml(r.status)}</span>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>

                    <div class="am-card">
                        <h2 style="font-size:20px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
                            <span style="color:#10B981;display:inline-flex;">${icons.bookmark(18)}</span>
                            Saved Clubs
                        </h2>
                        ${savedClubs.length === 0 ? `<p style="color:#9c96b2;margin:0;">Bookmark clubs you want to revisit later.</p>` : `
                            <div style="display:flex;flex-direction:column;gap:10px;">
                                ${savedClubs.map((c) => `
                                    <a href="club-detail.html?id=${encodeURIComponent(c.id)}" style="display:flex;justify-content:space-between;padding:12px;border-radius:12px;background:rgba(255,255,255,0.03);color:#fff;font-weight:600;">
                                        <span>${escapeHtml(c.name)}</span>
                                        <span style="color:#937AFF;font-size:13px;">${Number(c.member_count || 0)} members →</span>
                                    </a>
                                `).join('')}
                            </div>
                        `}
                    </div>
                </div>
            </div>
        `;
    }

    async function loadAll() {
        try {
            const [mRes, iRes, sRes] = await Promise.all([
                api.get('/memberships/my-clubs'),
                api.get('/memberships/my-invitations'),
                api.get('/clubs/saved/me'),
            ]);
            memberships = mRes.memberships || [];
            requests = mRes.requests || [];
            invitations = iRes.invitations || [];
            savedClubs = sRes.clubs || [];
            render();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    mount.addEventListener('click', async (e) => {
        const invBtn = e.target.closest('[data-inv-id]');
        if (invBtn) {
            const invId = invBtn.dataset.invId;
            const action = invBtn.dataset.invAction;
            try {
                const res = await api.post(`/memberships/invitation/${invId}/${action}`);
                toast.success(res.message || 'Updated invitation.');
                loadAll();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const leaveBtn = e.target.closest('[data-leave-club]');
        if (leaveBtn) {
            const clubId = leaveBtn.dataset.leaveClub;
            const name = leaveBtn.dataset.leaveName;
            if (!window.confirm(`Leave ${name}?`)) return;
            try {
                await api.delete(`/memberships/${clubId}/leave`);
                toast.success(`Left ${name}.`);
                loadAll();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        }
    });

    loadAll();
});
