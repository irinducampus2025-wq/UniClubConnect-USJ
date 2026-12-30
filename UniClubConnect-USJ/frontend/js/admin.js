// ============================================================================
//  ADMIN GOVERNANCE CONSOLE CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/admin.js
// ============================================================================
//  Supports:
//    - Platform Metrics overview
//    - Clubs Approval, Featuring, and Deletion (DELETE /api/clubs/:id)
//    - Users Role Assignment (PUT /api/admin/users/:id/role) & Suspend/Activate
//    - Live Contact Inquiries table from MySQL (recentInquiries)
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderLoader, renderRoleBadge, formatDateTime } = window.UCC;

    const mount = document.getElementById('admin-mount');
    mount.innerHTML = renderLoader('Loading admin overview...');

    const user = await auth.requireAuth(['admin']);
    if (!user) return;

    let stats = null;
    let recentInquiries = [];
    let clubs = [];
    let users = [];

    function render() {
        mount.innerHTML = `
            <div class="am-badge am-badge--coral" style="margin-bottom:10px;">Admin Console</div>
            <h1 style="font-size:32px;font-weight:800;margin-bottom:24px;">Platform <span class="hasHighlight">Governance</span></h1>

            ${stats ? `
                <div class="am-grid am-grid-4" style="margin-bottom:28px;">
                    <div class="am-card am-card-lift"><div style="font-size:32px;font-weight:800;color:#937AFF;">${Number(stats.total_users || 0)}</div><div style="color:#9c96b2;">Total Users</div></div>
                    <div class="am-card am-card-lift"><div style="font-size:32px;font-weight:800;color:#10B981;">${Number(stats.total_clubs || 0)}</div><div style="color:#9c96b2;">Active Clubs</div></div>
                    <div class="am-card am-card-lift"><div style="font-size:32px;font-weight:800;color:#38BDF8;">${Number(stats.total_events || 0)}</div><div style="color:#9c96b2;">Events</div></div>
                    <div class="am-card am-card-lift"><div style="font-size:32px;font-weight:800;color:#FF5353;">${Number(stats.inquiries || 0)}</div><div style="color:#9c96b2;">Inquiries</div></div>
                </div>
            ` : ''}

            <div class="am-card" style="margin-bottom:24px;">
                <h2 style="font-size:20px;margin-bottom:14px;">Clubs &amp; Societies</h2>
                <div class="am-table-wrap">
                    <table class="am-table">
                        <thead>
                            <tr><th>Name</th><th>Category</th><th>Members</th><th>Status</th><th>Actions</th></tr>
                        </thead>
                        <tbody>
                            ${clubs.map((c) => `
                                <tr>
                                    <td style="color:#fff;font-weight:600;"><a href="club-detail.html?id=${encodeURIComponent(c.id)}">${escapeHtml(c.name)}</a></td>
                                    <td>${escapeHtml(c.category_name || '')}</td>
                                    <td>${Number(c.member_count || 0)}</td>
                                    <td>${c.is_approved ? '<span class="am-chip am-chip--emerald">Approved</span>' : '<span class="am-chip am-chip--coral">Pending</span>'}</td>
                                    <td>
                                        <div style="display:flex;gap:8px;flex-wrap:wrap;">
                                            ${!c.is_approved ? `<button type="button" data-approve-club="${c.id}" class="am-chip" style="cursor:pointer;">Approve</button>` : ''}
                                            <button type="button" data-feature-club="${c.id}" class="am-chip am-chip--muted" style="cursor:pointer;">${c.is_featured ? 'Unfeature' : 'Feature'}</button>
                                            <button type="button" data-delete-club="${c.id}" data-club-name="${escapeHtml(c.name)}" class="am-chip am-chip--coral" style="cursor:pointer;">${icons.trash(12)} Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="am-card" style="margin-bottom:24px;">
                <h2 style="font-size:20px;margin-bottom:14px;">Users &amp; Access Permissions</h2>
                <div class="am-table-wrap">
                    <table class="am-table">
                        <thead>
                            <tr><th>Name</th><th>Email</th><th>Role</th><th>Change Role</th><th>Status</th><th>Action</th></tr>
                        </thead>
                        <tbody>
                            ${users.map((u) => `
                                <tr>
                                    <td style="color:#fff;font-weight:600;">${escapeHtml(u.full_name)}</td>
                                    <td>${escapeHtml(u.email)}</td>
                                    <td>${renderRoleBadge(u.role)}</td>
                                    <td>
                                        <select data-role-user="${u.id}" class="am-select" style="width:auto;padding:5px 10px;font-size:12.5px;" ${u.id === user.id ? 'disabled' : ''}>
                                            <option value="student" ${u.role === 'student' ? 'selected' : ''}>Student</option>
                                            <option value="club_leader" ${u.role === 'club_leader' ? 'selected' : ''}>Club Leader</option>
                                            <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option>
                                        </select>
                                    </td>
                                    <td>${u.is_active ? '<span class="am-chip am-chip--emerald">Active</span>' : '<span class="am-chip am-chip--coral">Suspended</span>'}</td>
                                    <td>
                                        ${u.id === user.id
                                            ? '<span class="am-chip am-chip--muted">Current Admin</span>'
                                            : `<button type="button" data-toggle-user="${u.id}" class="am-chip am-chip--muted" style="cursor:pointer;">${u.is_active ? 'Suspend' : 'Activate'}</button>`}
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <div class="am-card">
                <h2 style="font-size:20px;margin-bottom:14px;">Recent Contact Inquiries</h2>
                ${recentInquiries.length === 0 ? `<p style="color:#9c96b2;margin:0;">No contact inquiries submitted yet.</p>` : `
                    <div class="am-table-wrap">
                        <table class="am-table">
                            <thead>
                                <tr><th>Name</th><th>Email</th><th>Subject</th><th>Message</th><th>Received</th></tr>
                            </thead>
                            <tbody>
                                ${recentInquiries.map((inq) => `
                                    <tr>
                                        <td style="color:#fff;font-weight:600;">${escapeHtml(inq.name)}</td>
                                        <td>${escapeHtml(inq.email)}</td>
                                        <td>${escapeHtml(inq.subject)}</td>
                                        <td style="max-width:300px;">${escapeHtml(inq.message)}</td>
                                        <td style="white-space:nowrap;font-size:12.5px;color:#9c96b2;">${escapeHtml(formatDateTime(inq.created_at))}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                `}
            </div>
        `;
    }

    async function load() {
        try {
            const [d, c, u] = await Promise.all([
                api.get('/admin/dashboard'),
                api.get('/admin/clubs'),
                api.get('/admin/users'),
            ]);
            stats = d.stats;
            recentInquiries = d.recentInquiries || [];
            clubs = c.clubs || [];
            users = u.users || [];
            render();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    mount.addEventListener('click', async (e) => {
        const approveBtn = e.target.closest('[data-approve-club]');
        if (approveBtn) {
            try {
                await api.put(`/admin/clubs/${approveBtn.dataset.approveClub}/approve`);
                toast.success('Club approved!');
                load();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const featBtn = e.target.closest('[data-feature-club]');
        if (featBtn) {
            try {
                await api.put(`/admin/clubs/${featBtn.dataset.featureClub}/feature`);
                toast.success('Updated featured status.');
                load();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const delClubBtn = e.target.closest('[data-delete-club]');
        if (delClubBtn) {
            const name = delClubBtn.dataset.clubName || 'this club';
            if (!window.confirm(`Delete "${name}" from active clubs?`)) return;
            try {
                await api.delete(`/clubs/${delClubBtn.dataset.deleteClub}`);
                toast.success('Club deleted.');
                load();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const userBtn = e.target.closest('[data-toggle-user]');
        if (userBtn) {
            try {
                await api.put(`/admin/users/${userBtn.dataset.toggleUser}/toggle-active`);
                toast.success('User status updated.');
                load();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        }
    });

    mount.addEventListener('change', async (e) => {
        const roleSel = e.target.closest('[data-role-user]');
        if (!roleSel) return;
        const userId = roleSel.dataset.roleUser;
        const role = roleSel.value;
        try {
            await api.put(`/admin/users/${userId}/role`, { role });
            toast.success('User role updated!');
            load();
        } catch (err) {
            toast.error(getErrMsg(err));
            load();
        }
    });

    load();
});
