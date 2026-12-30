// ============================================================================
//  UNITALENT PROJECT MATCHING CONTROLLER (Full CRUD + Skill-Match Scoring)
//  File: frontend/js/projects.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const {
        api,
        auth,
        icons,
        toast,
        escapeHtml,
        getErrMsg,
        renderAvatar,
        renderLoader,
        renderEmptyState,
        formatDate,
        validateForm,
        clearFormErrors,
    } = window.UCC;

    const QUICK_SKILLS = ['JavaScript', 'Node.js', 'MySQL', 'UI/UX', 'Bootstrap', 'Python', 'Cybersecurity', 'Robotics', 'Arduino', 'Photography', 'Marketing'];

    const searchInput = document.getElementById('projects-search');
    const statusSelect = document.getElementById('projects-status');
    const categorySelect = document.getElementById('projects-category');
    const sortSelect = document.getElementById('projects-sort');
    const skillChipsEl = document.getElementById('projects-skill-chips');
    const bannerEl = document.getElementById('projects-match-banner');
    const resultsEl = document.getElementById('projects-results');

    const modalEl = document.getElementById('project-modal');
    const modalTitleEl = document.getElementById('project-modal-title');
    const formEl = document.getElementById('project-form');
    const clubSelectEl = document.getElementById('proj-club');

    let projects = [];
    let userSkills = [];
    let activeSkill = '';
    let debounceTimer = null;

    function statusMeta(status) {
        if (status === 'recruiting') return { label: 'Recruiting', cls: 'am-chip am-chip--emerald' };
        if (status === 'in_progress') return { label: 'In Progress', cls: 'am-chip' };
        return { label: 'Completed', cls: 'am-chip am-chip--muted' };
    }

    function renderSkillChips() {
        if (!skillChipsEl) return;
        skillChipsEl.innerHTML = `
            <span style="font-size:12.5px;color:#9c96b2;font-weight:600;">Filter by Skill:</span>
            <button type="button" data-skill="" class="am-chip ${activeSkill === '' ? '' : 'am-chip--muted'}" style="cursor:pointer;">All Skills</button>
            ${QUICK_SKILLS.map((s) => `
                <button type="button" data-skill="${escapeHtml(s)}" class="am-chip ${activeSkill === s ? '' : 'am-chip--muted'}" style="cursor:pointer;">${escapeHtml(s)}</button>
            `).join('')}
        `;
    }

    function renderMatchBanner() {
        if (!bannerEl) return;
        const user = auth.getUser();
        if (user) {
            const skillsHtml = userSkills.length
                ? userSkills.map((sk) => `<span class="am-chip am-chip--emerald">${escapeHtml(sk)}</span>`).join(' ')
                : '<span style="color:#a8a2bc;font-size:13.5px;">Add skills on your profile to boost match scores.</span>';
            bannerEl.innerHTML = `
                <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                    <span class="am-badge am-badge--emerald">Live Skill Matcher Active</span>
                    <span style="font-size:14px;color:#d6d0e8;">Matching projects against your skills:</span>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">${skillsHtml}</div>
                </div>
                <a href="profile.html" class="cir-btn cir-btn--ghost cir-btn--sm"><span>Update My Skills</span></a>
            `;
        } else {
            bannerEl.innerHTML = `
                <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
                    <span class="am-badge">Smart Matching</span>
                    <span style="font-size:14px;color:#d6d0e8;">Sign in to calculate your exact <strong>Skill Match %</strong> for every USJ project and join teams with 1 click.</span>
                </div>
                <a href="login.html" class="cir-btn cir-btn--primary cir-btn--sm"><span>Sign In to Match</span></a>
            `;
        }
    }

    function renderProjects() {
        const user = auth.getUser();
        if (!projects.length) {
            resultsEl.innerHTML = renderEmptyState(
                'No matching projects found',
                'Try clearing your filters or launch a new USJ project to recruit teammates.',
                `<button type="button" id="empty-create-btn" class="cir-btn cir-btn--primary cir-btn--sm"><span>+ Post New Project</span></button>`
            );
            document.getElementById('empty-create-btn')?.addEventListener('click', () => openModal(null));
            return;
        }

        resultsEl.innerHTML = `
            <div class="am-grid am-grid-2">
                ${projects.map((p) => {
                    const sm = statusMeta(p.status);
                    const isOwner = user && Number(user.id) === Number(p.owner_id);
                    const canManage = isOwner || (user && user.role === 'admin');
                    const matchedSet = new Set((p.matched_skills || []).map((s) => s.toLowerCase()));
                    const slotsLeft = Math.max(0, Number(p.team_size) - Number(p.current_members));
                    const pct = Math.min(100, Math.round((Number(p.current_members) / Math.max(1, Number(p.team_size))) * 100));

                    const matchBadge = user && p.required_skills.length > 0
                        ? `<span class="am-chip ${p.match_score >= 50 ? 'am-chip--emerald' : 'am-chip'}" title="Matched ${p.matched_skills.length} of ${p.required_skills.length} required skills">${p.match_score}% Skill Match</span>`
                        : '';

                    const memberAvatars = (p.members || []).slice(0, 5).map((m) => `
                        <a href="profile.html?id=${encodeURIComponent(m.user_id)}" title="${escapeHtml(m.full_name)} (${escapeHtml(m.role_in_project || 'Contributor')})">
                            ${renderAvatar(m.avatar_url, m.full_name, 30)}
                        </a>
                    `).join('');

                    let actionBtn = '';
                    if (isOwner) {
                        actionBtn = `<span class="am-chip am-chip--muted">You Lead This Project</span>`;
                    } else if (p.is_member) {
                        actionBtn = `<button type="button" data-join-id="${p.id}" class="cir-btn cir-btn--ghost cir-btn--sm"><span>✓ Joined (Leave Team)</span></button>`;
                    } else if (p.status === 'recruiting' && slotsLeft > 0) {
                        actionBtn = `<button type="button" data-join-id="${p.id}" class="cir-btn cir-btn--primary cir-btn--sm"><span>Join Project Team</span></button>`;
                    } else {
                        actionBtn = `<span class="am-chip am-chip--muted">${p.status === 'recruiting' ? 'Team Full' : sm.label}</span>`;
                    }

                    return `
                        <article class="am-card am-card-lift" style="display:flex;flex-direction:column;gap:14px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                                    <span class="${sm.cls}">${sm.label}</span>
                                    <span class="am-chip am-chip--muted">${escapeHtml(p.category || 'Project')}</span>
                                </div>
                                ${matchBadge}
                            </div>

                            <div>
                                <h2 style="font-size:21px;margin:0 0 6px;">${escapeHtml(p.title)}</h2>
                                <div style="display:flex;gap:12px;flex-wrap:wrap;font-size:13px;color:#9c96b2;">
                                    <span>Led by <a href="profile.html?id=${encodeURIComponent(p.owner_id)}" style="color:#d6d0e8;font-weight:600;">${escapeHtml(p.owner_name)}</a></span>
                                    ${p.club_name ? `<span>• <a href="club-detail.html?id=${encodeURIComponent(p.club_id)}" style="color:#937AFF;font-weight:600;">${escapeHtml(p.club_name)}</a></span>` : '<span>• Independent USJ Team</span>'}
                                </div>
                            </div>

                            <p style="color:#a8a2bc;font-size:14.5px;margin:0;flex:1;">${escapeHtml(p.description)}</p>

                            <div>
                                <div style="font-size:12px;color:#9c96b2;margin-bottom:6px;font-weight:600;">REQUIRED SKILLS</div>
                                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                                    ${p.required_skills.length
                                        ? p.required_skills.map((sk) => {
                                            const isMatch = matchedSet.has(sk.toLowerCase());
                                            return `<span class="am-chip ${isMatch ? 'am-chip--emerald' : 'am-chip--muted'}">${isMatch ? '✓ ' : ''}${escapeHtml(sk)}</span>`;
                                        }).join('')
                                        : '<span class="am-chip am-chip--muted">Open to all skills</span>'}
                                </div>
                            </div>

                            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.06);">
                                <div style="display:flex;align-items:center;gap:10px;">
                                    <div style="display:flex;gap:4px;align-items:center;">${memberAvatars}</div>
                                    <span style="font-size:13px;color:#cbc4dc;font-weight:600;">${p.current_members}/${p.team_size} members (${slotsLeft} open)</span>
                                </div>
                                ${p.deadline ? `<span style="font-size:12.5px;color:#9c96b2;display:inline-flex;align-items:center;gap:5px;">${icons.calendar(14)} Due ${escapeHtml(formatDate(p.deadline))}</span>` : ''}
                            </div>

                            <div style="height:5px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;">
                                <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#937AFF,#10B981);"></div>
                            </div>

                            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-top:4px;">
                                <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                                    ${actionBtn}
                                    ${p.repo_url ? `<a href="${escapeHtml(p.repo_url)}" target="_blank" rel="noopener noreferrer" class="am-icon-circle" title="View GitHub Repo">${icons.github(16)}</a>` : ''}
                                </div>
                                ${canManage ? `
                                    <div style="display:flex;gap:6px;">
                                        <button type="button" data-edit-id="${p.id}" class="am-icon-circle" title="Edit Project">${icons.edit(15)}</button>
                                        <button type="button" data-delete-id="${p.id}" class="am-icon-circle am-icon-circle--danger" title="Delete Project">${icons.trash(15)}</button>
                                    </div>
                                ` : ''}
                            </div>
                        </article>
                    `;
                }).join('')}
            </div>
        `;
    }

    async function loadProjects() {
        resultsEl.innerHTML = renderLoader('Matching USJ projects...');
        try {
            const params = { sort: sortSelect.value || 'match' };
            if (searchInput.value.trim()) params.search = searchInput.value.trim();
            if (statusSelect.value) params.status = statusSelect.value;
            if (categorySelect.value) params.category = categorySelect.value;
            if (activeSkill) params.skill = activeSkill;

            const res = await api.get('/projects', params);
            projects = res.projects || [];
            userSkills = res.user_skills || [];
            renderMatchBanner();
            renderProjects();
        } catch (err) {
            toast.error(getErrMsg(err));
            resultsEl.innerHTML = renderEmptyState('Unable to load projects', getErrMsg(err));
        }
    }

    async function loadClubsForModal() {
        try {
            const res = await api.get('/clubs', { limit: 50 });
            const clubs = res.clubs || [];
            clubSelectEl.innerHTML = `
                <option value="">Independent Student Project</option>
                ${clubs.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
            `;
        } catch {
            // Leave default option
        }
    }

    function openModal(project = null) {
        if (!auth.isAuthenticated()) {
            toast.error('Please sign in to post or edit a project.');
            window.location.href = 'login.html';
            return;
        }
        clearFormErrors(formEl);
        if (project) {
            modalTitleEl.textContent = 'Edit Project';
            document.getElementById('proj-id').value = project.id;
            document.getElementById('proj-title').value = project.title || '';
            document.getElementById('proj-category').value = project.category || 'Web Development';
            document.getElementById('proj-club').value = project.club_id || '';
            document.getElementById('proj-summary').value = project.summary || '';
            document.getElementById('proj-description').value = project.description || '';
            document.getElementById('proj-skills').value = (project.required_skills || []).join(', ');
            document.getElementById('proj-team-size').value = project.team_size || 4;
            document.getElementById('proj-status').value = project.status || 'recruiting';
            document.getElementById('proj-deadline').value = project.deadline ? String(project.deadline).slice(0, 10) : '';
            document.getElementById('proj-repo').value = project.repo_url || '';
        } else {
            modalTitleEl.textContent = 'Post a Campus Project';
            formEl.reset();
            document.getElementById('proj-id').value = '';
            document.getElementById('proj-team-size').value = 4;
        }
        modalEl.classList.remove('hidden');
    }

    function closeModal() {
        modalEl.classList.add('hidden');
    }

    document.getElementById('open-create-project')?.addEventListener('click', async () => {
        await auth.verifySession();
        openModal(null);
    });
    document.getElementById('close-project-modal')?.addEventListener('click', closeModal);
    document.getElementById('cancel-project-modal')?.addEventListener('click', closeModal);
    modalEl?.addEventListener('click', (e) => {
        if (e.target === modalEl) closeModal();
    });

    formEl?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(formEl, [
            { id: 'proj-title', required: true, minLength: 4, maxLength: 160, label: 'Project title' },
            { id: 'proj-description', required: true, minLength: 15, maxLength: 3000, label: 'Project description' },
            { id: 'proj-skills', required: true, minLength: 2, label: 'Required skills' },
            { id: 'proj-team-size', required: true, min: 2, label: 'Team size' },
            { id: 'proj-repo', url: true, label: 'Repository URL' },
        ]);
        if (!ok) {
            toast.error('Please fix the highlighted fields.');
            return;
        }

        const id = document.getElementById('proj-id').value;
        const payload = {
            title: document.getElementById('proj-title').value.trim(),
            category: document.getElementById('proj-category').value,
            club_id: document.getElementById('proj-club').value || null,
            summary: document.getElementById('proj-summary').value.trim(),
            description: document.getElementById('proj-description').value.trim(),
            required_skills: document.getElementById('proj-skills').value.split(',').map((s) => s.trim()).filter(Boolean),
            team_size: Number(document.getElementById('proj-team-size').value) || 4,
            status: document.getElementById('proj-status').value,
            deadline: document.getElementById('proj-deadline').value || null,
            repo_url: document.getElementById('proj-repo').value.trim() || null,
        };

        const btn = document.getElementById('save-project-btn');
        btn.disabled = true;
        try {
            if (id) {
                const res = await api.put(`/projects/${id}`, payload);
                toast.success(res.message || 'Project updated!');
            } else {
                const res = await api.post('/projects', payload);
                toast.success(res.message || 'Project published!');
            }
            closeModal();
            await loadProjects();
        } catch (err) {
            toast.error(getErrMsg(err));
        } finally {
            btn.disabled = false;
        }
    });

    searchInput?.addEventListener('input', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadProjects, 200);
    });
    statusSelect?.addEventListener('change', loadProjects);
    categorySelect?.addEventListener('change', loadProjects);
    sortSelect?.addEventListener('change', loadProjects);

    skillChipsEl?.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-skill]');
        if (!btn) return;
        activeSkill = btn.dataset.skill;
        renderSkillChips();
        loadProjects();
    });

    resultsEl?.addEventListener('click', async (e) => {
        const joinBtn = e.target.closest('[data-join-id]');
        if (joinBtn) {
            const projectId = Number(joinBtn.dataset.joinId);
            await auth.verifySession();
            if (!auth.isAuthenticated()) {
                toast.error('Please sign in to join a project team.');
                window.location.href = 'login.html';
                return;
            }
            try {
                const res = await api.post(`/projects/${projectId}/join`, { role_in_project: 'Contributor' });
                toast.success(res.message || 'Team membership updated!');
                await loadProjects();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const editBtn = e.target.closest('[data-edit-id]');
        if (editBtn) {
            const proj = projects.find((p) => Number(p.id) === Number(editBtn.dataset.editId));
            if (proj) openModal(proj);
            return;
        }

        const delBtn = e.target.closest('[data-delete-id]');
        if (delBtn) {
            const projectId = Number(delBtn.dataset.deleteId);
            if (!window.confirm('Delete this project? This action cannot be undone.')) return;
            try {
                await api.delete(`/projects/${projectId}`);
                toast.success('Project deleted.');
                await loadProjects();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        }
    });

    document.addEventListener('ucc:auth-changed', () => {
        loadProjects();
    });

    renderSkillChips();
    renderMatchBanner();
    loadClubsForModal();
    auth.verifySession().then(() => {
        renderMatchBanner();
        loadProjects();
    });
});
