// ============================================================================
//  STUDENT TALENT & MENTORS DIRECTORY CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/students.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderAvatar, renderRoleBadge, renderLoader, renderEmptyState } = window.UCC;

    const SKILLS = ['JavaScript', 'Bootstrap', 'Node.js', 'MySQL', 'Python', 'UI/UX', 'Robotics', 'Photography', 'Marketing', 'Public Speaking', 'Leadership'];

    const searchInput = document.getElementById('students-search');
    const facultySelect = document.getElementById('students-faculty');
    const mentorsCheckbox = document.getElementById('students-mentors-only');
    const skillsWrap = document.getElementById('students-skills');
    const resultsMount = document.getElementById('students-results');

    const inviteModal = document.getElementById('invite-modal');
    const inviteModalTitle = document.getElementById('invite-modal-title');
    const inviteClubSelect = document.getElementById('invite-club-id');
    const inviteRoleInput = document.getElementById('invite-role');
    const inviteMsgInput = document.getElementById('invite-message');
    const inviteForm = document.getElementById('invite-form');

    let selectedSkill = '';
    let students = [];
    let myClubs = [];
    let inviteTarget = null;
    let debounceTimer = null;

    const availLabel = {
        open_to_join: { text: 'Open to Join Clubs', cls: 'am-chip--emerald' },
        mentor_available: { text: 'Mentor Available', cls: '' },
        seeking_mentorship: { text: 'Seeking Mentor', cls: 'am-chip--coral' },
        busy: { text: 'Busy', cls: 'am-chip--muted' },
    };

    function renderSkillPills() {
        skillsWrap.innerHTML = [
            `<button type="button" data-skill="" class="cir-tabs__t am-filter-pill ${selectedSkill === '' ? 'active' : ''}">All Skills</button>`,
            ...SKILLS.map((sk) => `<button type="button" data-skill="${escapeHtml(sk)}" class="cir-tabs__t am-filter-pill ${selectedSkill === sk ? 'active' : ''}">${escapeHtml(sk)}</button>`),
        ].join('');
    }

    function renderStudents() {
        if (!students.length) {
            resultsMount.innerHTML = renderEmptyState('No matching profiles', 'Adjust your skill or faculty filters to view more students.');
            return;
        }
        const user = auth.getUser();

        resultsMount.innerHTML = `
            <div class="am-grid am-grid-3">
                ${students.map((st) => {
                    const av = availLabel[st.availability] || availLabel.open_to_join;
                    const skills = Array.isArray(st.skills) ? st.skills.slice(0, 4) : [];
                    const joinedClubs = Array.isArray(st.clubs) ? st.clubs : [];
                    const canMessage = Boolean(user && user.id !== st.id);
                    const canInvite = myClubs.length > 0 && (!user || st.id !== user.id);

                    return `
                        <div class="am-card am-card-lift" style="display:flex;flex-direction:column;gap:12px;">
                            <div style="display:flex;gap:12px;align-items:center;">
                                ${renderAvatar(st.avatar_url, st.full_name, 52)}
                                <div style="min-width:0;">
                                    <a href="profile.html?id=${encodeURIComponent(st.id)}" style="color:#fff;font-weight:700;font-size:17px;display:block;">${escapeHtml(st.full_name)}</a>
                                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
                                        ${renderRoleBadge(st.role)}
                                        <span class="am-chip ${av.cls}">${av.text}</span>
                                    </div>
                                </div>
                            </div>

                            <div style="font-size:13.5px;color:#cbc4dc;">${escapeHtml(st.headline || `${st.year_of_study || ''} • ${st.faculty || ''}`)}</div>
                            <div style="font-size:12.5px;color:#8f89a5;">${escapeHtml(st.faculty || '')} • ${escapeHtml(st.year_of_study || '')}</div>

                            <div style="display:flex;flex-wrap:wrap;gap:6px;">
                                ${skills.map((sk) => `<span class="am-chip am-chip--muted">${escapeHtml(sk)}</span>`).join('')}
                            </div>

                            <div style="border-top:1px solid rgba(255,255,255,0.06);padding-top:10px;flex:1;">
                                <div style="font-size:11.5px;color:#9c96b2;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.04em;">
                                    Clubs &amp; Societies (${joinedClubs.length})
                                </div>
                                ${joinedClubs.length > 0 ? `
                                    <div style="display:flex;flex-direction:column;gap:5px;">
                                        ${joinedClubs.slice(0, 2).map((c) => `
                                            <a href="club-detail.html?id=${encodeURIComponent(c.club_id)}" style="font-size:12.5px;color:#d7ccff;">
                                                • ${escapeHtml(c.club_name)} <span style="color:#8f89a5;">(${escapeHtml(c.position_title || c.club_role)})</span>
                                            </a>
                                        `).join('')}
                                    </div>
                                ` : `<span style="font-size:12.5px;color:#7d7890;">Not in a club yet — invite them!</span>`}
                            </div>

                            <div style="display:flex;gap:8px;margin-top:4px;">
                                <a href="profile.html?id=${encodeURIComponent(st.id)}" class="cir-btn cir-btn--ghost cir-btn--sm" style="flex:1;"><span>Profile</span></a>
                                ${canMessage ? `
                                    <a href="messages.html?to=${encodeURIComponent(st.id)}" class="cir-btn cir-btn--ghost cir-btn--sm" title="Message">
                                        ${icons.message(15)}
                                    </a>
                                ` : ''}
                                ${canInvite ? `
                                    <button type="button" data-invite-id="${st.id}" class="cir-btn cir-btn--primary cir-btn--sm" title="Invite to Club">
                                        ${icons.send(14)}
                                        <span>Invite</span>
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    async function loadStudents() {
        resultsMount.innerHTML = renderLoader('Loading USJ student directory...');
        try {
            const params = {};
            if (searchInput.value.trim()) params.search = searchInput.value.trim();
            if (facultySelect.value) params.faculty = facultySelect.value;
            if (selectedSkill) params.skill = selectedSkill;
            if (mentorsCheckbox.checked) params.availability = 'mentor_available';

            const res = await api.get('/users/students', params);
            students = res.students || [];
            renderStudents();
        } catch (err) {
            toast.error(getErrMsg(err));
            resultsMount.innerHTML = renderEmptyState('Unable to load students', getErrMsg(err));
        }
    }

    renderSkillPills();

    // Check if logged in as club leader or admin to enable Invite button
    const user = await auth.verifySession();
    if (user && (user.role === 'club_leader' || user.role === 'admin')) {
        try {
            const res = await api.get('/clubs/my-managed');
            myClubs = res.clubs || [];
            inviteClubSelect.innerHTML = myClubs.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
        } catch {
            myClubs = [];
        }
    }

    loadStudents();

    skillsWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-skill]');
        if (!btn) return;
        selectedSkill = btn.dataset.skill;
        renderSkillPills();
        loadStudents();
    });

    searchInput.addEventListener('input', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadStudents, 200);
    });
    facultySelect.addEventListener('change', loadStudents);
    mentorsCheckbox.addEventListener('change', loadStudents);

    resultsMount.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-invite-id]');
        if (!btn) return;
        const targetId = Number(btn.dataset.inviteId);
        inviteTarget = students.find((s) => s.id === targetId);
        if (!inviteTarget) return;
        inviteModalTitle.textContent = `Invite ${inviteTarget.full_name}`;
        inviteModal.classList.remove('hidden');
    });

    function closeInviteModal() {
        inviteModal.classList.add('hidden');
        inviteTarget = null;
    }

    inviteModal.addEventListener('click', (e) => {
        if (e.target === inviteModal) closeInviteModal();
    });
    document.getElementById('invite-cancel-btn')?.addEventListener('click', closeInviteModal);

    inviteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!inviteTarget) return;
        try {
            await api.post(`/clubs/${inviteClubSelect.value}/invite`, {
                student_id: inviteTarget.id,
                suggested_role: inviteRoleInput.value.trim() || 'Member',
                message: inviteMsgInput.value.trim(),
            });
            toast.success(`Invitation sent to ${inviteTarget.full_name}!`);
            inviteMsgInput.value = '';
            closeInviteModal();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });
});
