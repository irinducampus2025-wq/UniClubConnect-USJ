// ============================================================================
//  CLUB LEADER COMMAND CENTER CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/club-dashboard.js
// ============================================================================
//  Full CRUD (Create, Read, Update, Delete) for 3 core entities:
//    1. Clubs             (POST, GET, PUT, DELETE /api/clubs)
//    2. Committee Members (POST, GET, PUT, DELETE /api/committee)
//    3. Events            (POST, GET, PUT, DELETE /api/events)
//  Plus Join Request Approvals/Rejections via MySQL ACID Transactions!
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const {
        api,
        auth,
        icons,
        toast,
        escapeHtml,
        getErrMsg,
        renderLoader,
        formatDateTime,
        validateForm,
        clearFormErrors,
    } = window.UCC;

    const mount = document.getElementById('club-dashboard-mount');
    mount.innerHTML = renderLoader('Loading club command center...');

    const user = await auth.requireAuth(['club_leader', 'admin']);
    if (!user) return;

    const commModal = document.getElementById('comm-modal');
    const commModalTitle = document.getElementById('comm-modal-title');
    const commForm = document.getElementById('comm-form');

    const eventModal = document.getElementById('event-modal');
    const eventModalTitle = document.getElementById('event-modal-title');
    const eventSubmitLabel = document.getElementById('event-submit-label');
    const eventForm = document.getElementById('event-form');

    const newClubModal = document.getElementById('new-club-modal');
    const clubModalTitle = document.getElementById('club-modal-title');
    const clubSubmitLabel = document.getElementById('club-submit-label');
    const newClubForm = document.getElementById('new-club-form');
    const ncCategorySelect = document.getElementById('nc-category');

    let clubs = [];
    let categories = [];
    let selectedClubId = '';
    let requests = [];
    let committee = [];
    let events = [];
    let currentTab = 'requests';

    let editingCommitteeId = null; // null = create, number = edit
    let editingEventId = null;     // null = create, number = edit
    let editingClubId = null;      // null = create, number = edit

    function toDatetimeLocal(dateStr) {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        if (Number.isNaN(d.getTime())) return '';
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    }

    function closeAllModals() {
        commModal.classList.add('hidden');
        eventModal.classList.add('hidden');
        newClubModal.classList.add('hidden');
    }

    [commModal, eventModal, newClubModal].forEach((m) => {
        m.addEventListener('click', (e) => {
            if (e.target === m) closeAllModals();
        });
    });
    document.getElementById('comm-cancel-btn')?.addEventListener('click', closeAllModals);
    document.getElementById('ev-cancel-btn')?.addEventListener('click', closeAllModals);
    document.getElementById('nc-cancel-btn')?.addEventListener('click', closeAllModals);

    // ---- COMMITTEE MODAL OPENERS ----
    function openAddCommittee() {
        editingCommitteeId = null;
        clearFormErrors(commForm);
        commModalTitle.textContent = 'Add Committee Member';
        document.getElementById('comm-name').value = '';
        document.getElementById('comm-role').value = '';
        document.getElementById('comm-email').value = '';
        document.getElementById('comm-dept').value = '';
        document.getElementById('comm-year').value = '';
        document.getElementById('comm-order').value = committee.length + 1;
        document.getElementById('comm-bio').value = '';
        commModal.classList.remove('hidden');
    }

    function openEditCommittee(cm) {
        editingCommitteeId = cm.id;
        clearFormErrors(commForm);
        commModalTitle.textContent = 'Edit Committee Member';
        document.getElementById('comm-name').value = cm.full_name || '';
        document.getElementById('comm-role').value = cm.role_title || '';
        document.getElementById('comm-email').value = cm.email || '';
        document.getElementById('comm-dept').value = cm.department || '';
        document.getElementById('comm-year').value = cm.year_of_study || '';
        document.getElementById('comm-order').value = cm.display_order || 10;
        document.getElementById('comm-bio').value = cm.bio || '';
        commModal.classList.remove('hidden');
    }

    // ---- EVENT MODAL OPENERS (CREATE + UPDATE) ----
    function openCreateEvent() {
        editingEventId = null;
        clearFormErrors(eventForm);
        eventForm.reset();
        eventModalTitle.textContent = 'Publish New Event';
        eventSubmitLabel.textContent = 'Publish Event';
        document.getElementById('ev-category').value = 'Workshop';
        document.getElementById('ev-mode').value = 'in_person';
        document.getElementById('ev-capacity').value = 100;
        eventModal.classList.remove('hidden');
    }

    function openEditEvent(ev) {
        editingEventId = ev.id;
        clearFormErrors(eventForm);
        eventModalTitle.textContent = 'Edit Event';
        eventSubmitLabel.textContent = 'Save Changes';
        document.getElementById('ev-title').value = ev.title || '';
        document.getElementById('ev-desc').value = ev.description || '';
        document.getElementById('ev-date').value = toDatetimeLocal(ev.event_date);
        document.getElementById('ev-location').value = ev.location || '';
        document.getElementById('ev-category').value = ev.category || 'Workshop';
        document.getElementById('ev-mode').value = ev.event_mode || 'in_person';
        document.getElementById('ev-capacity').value = ev.capacity || 100;
        eventModal.classList.remove('hidden');
    }

    // ---- CLUB MODAL OPENERS (CREATE + UPDATE) ----
    function openCreateClub() {
        editingClubId = null;
        clearFormErrors(newClubForm);
        newClubForm.reset();
        clubModalTitle.textContent = 'Launch a New Club / Society';
        clubSubmitLabel.textContent = 'Create Club';
        newClubModal.classList.remove('hidden');
    }

    function openEditClub(club) {
        if (!club) return;
        editingClubId = club.id;
        clearFormErrors(newClubForm);
        clubModalTitle.textContent = `Edit ${club.name}`;
        clubSubmitLabel.textContent = 'Save Club Changes';
        document.getElementById('nc-name').value = club.name || '';
        document.getElementById('nc-tagline').value = club.tagline || '';
        document.getElementById('nc-category').value = String(club.category_id || 1);
        document.getElementById('nc-membership').value = club.membership_type || 'application_required';
        document.getElementById('nc-desc').value = club.description || '';
        document.getElementById('nc-location').value = club.location || '';
        document.getElementById('nc-schedule').value = club.meeting_schedule || '';
        document.getElementById('nc-faculty').value = club.faculty_scope || 'All Faculties';
        const skillsArr = Array.isArray(club.needed_skills) ? club.needed_skills : [];
        document.getElementById('nc-skills').value = skillsArr.join(', ');
        document.getElementById('nc-join-form').value = club.join_form_url || '';
        document.getElementById('nc-whatsapp').value = club.social_whatsapp || '';
        document.getElementById('nc-instagram').value = club.social_instagram || '';
        document.getElementById('nc-linkedin').value = club.social_linkedin || '';
        newClubModal.classList.remove('hidden');
    }

    function renderTabBody() {
        if (currentTab === 'requests') {
            return `
                <div class="am-card">
                    <h2 style="font-size:20px;margin-bottom:14px;">Incoming Join Requests</h2>
                    ${requests.length === 0 ? `<p style="color:#9c96b2;margin:0;">All caught up! No pending requests.</p>` : `
                        <div style="display:flex;flex-direction:column;gap:12px;">
                            ${requests.map((r) => `
                                <div style="padding:16px;border-radius:16px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
                                    <div>
                                        <a href="profile.html?id=${encodeURIComponent(r.user_id)}" style="color:#fff;font-weight:700;font-size:16px;">${escapeHtml(r.full_name)}</a>
                                        <div style="font-size:12.5px;color:#937AFF;">${escapeHtml(r.faculty || '')} • ${escapeHtml(r.year_of_study || '')} • Team: ${escapeHtml(r.preferred_team || 'General')}</div>
                                        ${r.message ? `<div style="font-size:13.5px;color:#bcb5d1;margin-top:4px;">"${escapeHtml(r.message)}"</div>` : ''}
                                        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
                                            ${(r.skills || []).slice(0, 4).map((s) => `<span class="am-chip am-chip--muted">${escapeHtml(s)}</span>`).join('')}
                                        </div>
                                    </div>
                                    <div style="display:flex;gap:8px;">
                                        <button type="button" data-req-id="${r.id}" data-req-action="approve" class="cir-btn cir-btn--primary cir-btn--sm">
                                            ${icons.check(14)} <span>Approve</span>
                                        </button>
                                        <button type="button" data-req-id="${r.id}" data-req-action="reject" class="cir-btn cir-btn--danger cir-btn--sm">
                                            ${icons.close(14)} <span>Reject</span>
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>
            `;
        }

        if (currentTab === 'committee') {
            return `
                <div class="am-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
                        <h2 style="font-size:20px;margin:0;display:flex;align-items:center;gap:8px;">
                            <span style="color:#937AFF;display:inline-flex;">${icons.users(19)}</span>
                            Committee &amp; Leaders Roster
                        </h2>
                        <button type="button" id="btn-add-committee" class="cir-btn cir-btn--primary cir-btn--sm">
                            ${icons.plus(14)} <span>Add Leader</span>
                        </button>
                    </div>
                    <div class="am-table-wrap">
                        <table class="am-table">
                            <thead>
                                <tr><th>Name</th><th>Role / Position</th><th>Department</th><th>Email</th><th>Actions</th></tr>
                            </thead>
                            <tbody>
                                ${committee.map((cm) => `
                                    <tr>
                                        <td style="color:#fff;font-weight:600;">${escapeHtml(cm.full_name)}</td>
                                        <td><span class="am-chip">${escapeHtml(cm.role_title)}</span></td>
                                        <td>${escapeHtml(cm.department || '—')}</td>
                                        <td>${escapeHtml(cm.email || '—')}</td>
                                        <td>
                                            <div style="display:flex;gap:8px;">
                                                <button type="button" data-edit-comm="${cm.id}" class="am-chip am-chip--muted" style="cursor:pointer;">${icons.edit(12)} Edit</button>
                                                <button type="button" data-del-comm="${cm.id}" class="am-chip am-chip--coral" style="cursor:pointer;">${icons.trash(12)}</button>
                                            </div>
                                        </td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            `;
        }

        return `
            <div class="am-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:10px;">
                    <h2 style="font-size:20px;margin:0;">Manage Club Events</h2>
                    <button type="button" id="btn-open-event-modal" class="cir-btn cir-btn--primary cir-btn--sm">
                        ${icons.plus(14)} <span>Create Event</span>
                    </button>
                </div>
                ${events.length === 0 ? `<p style="color:#9c96b2;">No events yet.</p>` : `
                    <div style="display:flex;flex-direction:column;gap:12px;">
                        ${events.map((ev) => `
                            <div style="padding:14px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
                                <div>
                                    <div style="color:#fff;font-weight:700;">${escapeHtml(ev.title)}</div>
                                    <div style="font-size:12.5px;color:#9c96b2;">${escapeHtml(formatDateTime(ev.event_date))} • ${escapeHtml(ev.location)} • ${Number(ev.rsvp_count || 0)} / ${Number(ev.capacity || 100)} RSVPs</div>
                                </div>
                                <div style="display:flex;gap:8px;">
                                    <button type="button" data-edit-event="${ev.id}" class="am-chip am-chip--muted" style="cursor:pointer;">${icons.edit(12)} Edit</button>
                                    <button type="button" data-del-event="${ev.id}" class="am-chip am-chip--coral" style="cursor:pointer;">${icons.trash(13)} Delete</button>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `}
            </div>
        `;
    }

    function render() {
        const activeClub = clubs.find((c) => String(c.id) === String(selectedClubId));

        mount.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;margin-bottom:26px;">
                <div>
                    <div class="am-badge" style="margin-bottom:10px;">Club Leader Dashboard</div>
                    <h1 style="font-size:clamp(1.9rem, 3.8vw, 2.8rem);font-weight:800;margin:0;">
                        Society <span class="hasHighlight">Command Center</span>
                    </h1>
                </div>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <a href="students.html" class="cir-btn cir-btn--primary cir-btn--sm"><span>Recruit Students</span>${icons.arrowUpRight(15)}</a>
                    <button type="button" id="btn-new-club" class="cir-btn cir-btn--ghost cir-btn--sm">${icons.plus(14)} <span>New Club</span></button>
                </div>
            </div>

            ${clubs.length === 0 ? `
                <div class="am-card" style="text-align:center;padding:50px;">
                    <h2>You don't manage any clubs yet</h2>
                    <p style="color:#9c96b2;margin-bottom:20px;">Launch your university society to start recruiting members and managing events.</p>
                    <button type="button" id="btn-create-first-club" class="cir-btn cir-btn--primary">
                        <span>Create Your First Club</span>
                        ${icons.arrowUpRight(16)}
                    </button>
                </div>
            ` : `
                <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:22px;">
                    <span style="color:#9c96b2;font-size:13.5px;">Active Club:</span>
                    <select id="active-club-select" class="am-select" style="width:auto;min-width:250px;">
                        ${clubs.map((c) => `<option value="${c.id}" ${String(c.id) === String(selectedClubId) ? 'selected' : ''}>${escapeHtml(c.name)} (${Number(c.member_count || 0)} members)</option>`).join('')}
                    </select>
                    ${activeClub ? `
                        <a href="club-detail.html?id=${encodeURIComponent(activeClub.id)}" style="color:#937AFF;font-size:13.5px;font-weight:600;">View Public Page →</a>
                        <button type="button" id="btn-edit-club" class="cir-btn cir-btn--ghost cir-btn--sm">${icons.edit(13)} <span>Edit Club</span></button>
                        <button type="button" id="btn-delete-club" class="cir-btn cir-btn--danger cir-btn--sm">${icons.trash(13)} <span>Delete Club</span></button>
                    ` : ''}
                </div>

                ${activeClub ? `
                    <div class="am-grid am-grid-4" style="margin-bottom:26px;">
                        <div class="am-card am-card-lift" style="padding:20px;"><div style="font-size:34px;font-weight:800;color:#937AFF;">${Number(activeClub.member_count || 0)}</div><div style="font-size:13.5px;color:#a8a2bc;">Total Active Members</div></div>
                        <div class="am-card am-card-lift" style="padding:20px;"><div style="font-size:34px;font-weight:800;color:#FF5353;">${requests.length}</div><div style="font-size:13.5px;color:#a8a2bc;">Pending Join Requests</div></div>
                        <div class="am-card am-card-lift" style="padding:20px;"><div style="font-size:34px;font-weight:800;color:#10B981;">${committee.length}</div><div style="font-size:13.5px;color:#a8a2bc;">Committee Leaders</div></div>
                        <div class="am-card am-card-lift" style="padding:20px;"><div style="font-size:34px;font-weight:800;color:#38BDF8;">${events.length}</div><div style="font-size:13.5px;color:#a8a2bc;">Club Events</div></div>
                    </div>
                ` : ''}

                <div id="cd-tabs" class="cir-tabs" style="margin-bottom:22px;overflow-x:auto;max-width:100%;">
                    <button type="button" data-tab="requests" class="cir-tabs__t ${currentTab === 'requests' ? 'active' : ''}">Join Requests (${requests.length})</button>
                    <button type="button" data-tab="committee" class="cir-tabs__t ${currentTab === 'committee' ? 'active' : ''}">Committee (${committee.length})</button>
                    <button type="button" data-tab="events" class="cir-tabs__t ${currentTab === 'events' ? 'active' : ''}">Events (${events.length})</button>
                </div>

                ${renderTabBody()}
            `}
        `;

        document.getElementById('btn-new-club')?.addEventListener('click', openCreateClub);
        document.getElementById('btn-create-first-club')?.addEventListener('click', openCreateClub);
        document.getElementById('btn-edit-club')?.addEventListener('click', () => openEditClub(activeClub));
        document.getElementById('btn-delete-club')?.addEventListener('click', async () => {
            if (!activeClub) return;
            if (!window.confirm(`Are you sure you want to delete "${activeClub.name}"?`)) return;
            try {
                await api.delete(`/clubs/${activeClub.id}`);
                toast.success('Club deleted.');
                selectedClubId = '';
                await loadClubs();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });
        document.getElementById('btn-add-committee')?.addEventListener('click', openAddCommittee);
        document.getElementById('btn-open-event-modal')?.addEventListener('click', openCreateEvent);

        document.getElementById('active-club-select')?.addEventListener('change', (e) => {
            selectedClubId = e.target.value;
            loadSelectedDetails();
        });
    }

    async function loadSelectedDetails() {
        if (!selectedClubId) {
            render();
            return;
        }
        try {
            const [rRes, cmRes, evRes] = await Promise.all([
                api.get(`/clubs/${selectedClubId}/join-requests`),
                api.get(`/committee/club/${selectedClubId}`),
                api.get('/events', { club_id: selectedClubId }),
            ]);
            requests = rRes.requests || [];
            committee = cmRes.committee || [];
            events = evRes.events || [];
            render();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    async function loadClubs() {
        try {
            const [cRes, catRes] = await Promise.all([
                api.get('/clubs/my-managed'),
                api.get('/categories'),
            ]);
            clubs = cRes.clubs || [];
            categories = catRes.categories || [];
            ncCategorySelect.innerHTML = categories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');

            if (clubs.length > 0 && (!selectedClubId || !clubs.some((c) => String(c.id) === String(selectedClubId)))) {
                selectedClubId = String(clubs[0].id);
            }
            if (selectedClubId) {
                await loadSelectedDetails();
            } else {
                render();
            }
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    mount.addEventListener('click', async (e) => {
        const tabBtn = e.target.closest('[data-tab]');
        if (tabBtn) {
            currentTab = tabBtn.dataset.tab;
            render();
            return;
        }

        const reqBtn = e.target.closest('[data-req-id]');
        if (reqBtn) {
            const reqId = reqBtn.dataset.reqId;
            const action = reqBtn.dataset.reqAction;
            try {
                const res = await api.post(`/memberships/join-request/${reqId}/${action}`);
                toast.success(res.message || 'Updated request.');
                await loadClubs();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const editCommBtn = e.target.closest('[data-edit-comm]');
        if (editCommBtn) {
            const id = Number(editCommBtn.dataset.editComm);
            const found = committee.find((c) => c.id === id);
            if (found) openEditCommittee(found);
            return;
        }

        const delCommBtn = e.target.closest('[data-del-comm]');
        if (delCommBtn) {
            const id = delCommBtn.dataset.delComm;
            if (!window.confirm('Remove this committee member?')) return;
            try {
                await api.delete(`/committee/${id}`);
                toast.success('Removed from committee.');
                loadSelectedDetails();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const editEvBtn = e.target.closest('[data-edit-event]');
        if (editEvBtn) {
            const id = Number(editEvBtn.dataset.editEvent);
            const found = events.find((ev) => ev.id === id);
            if (found) openEditEvent(found);
            return;
        }

        const delEvBtn = e.target.closest('[data-del-event]');
        if (delEvBtn) {
            const id = delEvBtn.dataset.delEvent;
            if (!window.confirm('Delete this event?')) return;
            try {
                await api.delete(`/events/${id}`);
                toast.success('Event deleted.');
                loadSelectedDetails();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        }
    });

    // Committee CREATE / UPDATE submit with client-side validation
    commForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(commForm, [
            { id: 'comm-name', required: true, minLength: 2, label: 'Full Name' },
            { id: 'comm-role', required: true, minLength: 2, label: 'Role Title' },
            { id: 'comm-email', email: true, label: 'Email' },
        ]);
        if (!ok) return;

        const payload = {
            full_name: document.getElementById('comm-name').value.trim(),
            role_title: document.getElementById('comm-role').value.trim(),
            email: document.getElementById('comm-email').value.trim(),
            department: document.getElementById('comm-dept').value.trim(),
            year_of_study: document.getElementById('comm-year').value.trim(),
            display_order: Number(document.getElementById('comm-order').value || 5),
            bio: document.getElementById('comm-bio').value.trim(),
        };
        try {
            if (editingCommitteeId === null) {
                await api.post(`/committee/club/${selectedClubId}`, payload);
                toast.success('Committee member added!');
            } else {
                await api.put(`/committee/${editingCommitteeId}`, payload);
                toast.success('Committee member updated!');
            }
            closeAllModals();
            loadSelectedDetails();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    // Event CREATE / UPDATE submit with client-side validation
    eventForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(eventForm, [
            { id: 'ev-title', required: true, minLength: 3, label: 'Event Title' },
            { id: 'ev-desc', required: true, minLength: 10, label: 'Description' },
            { id: 'ev-date', required: true, label: 'Date & Time' },
            { id: 'ev-location', required: true, minLength: 2, label: 'Location' },
            { id: 'ev-capacity', min: 1, label: 'Capacity' },
        ]);
        if (!ok) return;

        const payload = {
            club_id: Number(selectedClubId),
            title: document.getElementById('ev-title').value.trim(),
            description: document.getElementById('ev-desc').value.trim(),
            event_date: document.getElementById('ev-date').value,
            location: document.getElementById('ev-location').value.trim(),
            category: document.getElementById('ev-category').value.trim() || 'Workshop',
            event_mode: document.getElementById('ev-mode').value,
            capacity: Number(document.getElementById('ev-capacity').value || 100),
        };
        try {
            if (editingEventId === null) {
                await api.post('/events', payload);
                toast.success('Event published!');
            } else {
                await api.put(`/events/${editingEventId}`, payload);
                toast.success('Event updated!');
            }
            eventForm.reset();
            closeAllModals();
            loadSelectedDetails();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    // Club CREATE / UPDATE submit with client-side validation
    newClubForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(newClubForm, [
            { id: 'nc-name', required: true, minLength: 3, label: 'Club Name' },
            { id: 'nc-desc', required: true, minLength: 15, label: 'Description' },
            { id: 'nc-join-form', url: true, label: 'Join Form URL' },
            { id: 'nc-whatsapp', url: true, label: 'WhatsApp URL' },
            { id: 'nc-instagram', url: true, label: 'Instagram URL' },
            { id: 'nc-linkedin', url: true, label: 'LinkedIn URL' },
        ]);
        if (!ok) return;

        const payload = {
            name: document.getElementById('nc-name').value.trim(),
            tagline: document.getElementById('nc-tagline').value.trim(),
            category_id: document.getElementById('nc-category').value,
            membership_type: document.getElementById('nc-membership').value,
            description: document.getElementById('nc-desc').value.trim(),
            faculty_scope: document.getElementById('nc-faculty').value.trim() || 'All Faculties',
            location: document.getElementById('nc-location').value.trim(),
            meeting_schedule: document.getElementById('nc-schedule').value.trim(),
            needed_skills: document.getElementById('nc-skills').value.trim(),
            join_form_url: document.getElementById('nc-join-form').value.trim() || null,
            social_whatsapp: document.getElementById('nc-whatsapp').value.trim() || null,
            social_instagram: document.getElementById('nc-instagram').value.trim() || null,
            social_linkedin: document.getElementById('nc-linkedin').value.trim() || null,
        };
        try {
            if (editingClubId === null) {
                const res = await api.post('/clubs', payload);
                toast.success('Club created!');
                selectedClubId = String(res.club.id);
            } else {
                await api.put(`/clubs/${editingClubId}`, payload);
                toast.success('Club updated!');
            }
            newClubForm.reset();
            closeAllModals();
            await loadClubs();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    loadClubs();
});
