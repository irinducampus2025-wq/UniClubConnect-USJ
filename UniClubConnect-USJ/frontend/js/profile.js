// ============================================================================
//  LINKEDIN-STYLE STUDENT PROFILE CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/profile.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderAvatar, renderRoleBadge, renderLoader, validateForm, clearFormErrors } = window.UCC;

    const mount = document.getElementById('profile-mount');
    const editModal = document.getElementById('profile-edit-modal');
    const editForm = document.getElementById('profile-edit-form');

    const params = new URLSearchParams(window.location.search);
    const paramId = params.get('id');

    mount.innerHTML = renderLoader('Loading profile...');
    const currentUser = await auth.verifySession();

    const profileId = paramId || currentUser?.id;
    if (!profileId) {
        window.location.replace('login.html');
        return;
    }

    const isSelf = Boolean(currentUser && Number(profileId) === Number(currentUser.id));
    let profile = null;

    function openEditModal() {
        if (!profile) return;
        clearFormErrors(editForm);
        document.getElementById('edit-full-name').value = profile.full_name || '';
        document.getElementById('edit-headline').value = profile.headline || '';
        document.getElementById('edit-bio').value = profile.bio || '';
        document.getElementById('edit-department').value = profile.department || '';
        document.getElementById('edit-availability').value = profile.availability || 'open_to_join';
        document.getElementById('edit-skills').value = (profile.skills || []).join(', ');
        document.getElementById('edit-github').value = profile.github_url || '';
        document.getElementById('edit-linkedin').value = profile.linkedin_url || '';
        editModal.classList.remove('hidden');
    }

    function closeEditModal() {
        editModal.classList.add('hidden');
    }

    editModal.addEventListener('click', (e) => {
        if (e.target === editModal) closeEditModal();
    });
    document.getElementById('edit-cancel-btn')?.addEventListener('click', closeEditModal);

    function renderProfile() {
        if (!profile) {
            mount.innerHTML = `<h2>Profile not found.</h2>`;
            return;
        }
        document.title = `${profile.full_name} — UniTalent USJ`;

        const clubs = Array.isArray(profile.clubs) ? profile.clubs : [];
        const posts = Array.isArray(profile.posts) ? profile.posts : [];
        const skills = Array.isArray(profile.skills) ? profile.skills : [];

        mount.innerHTML = `
            <div class="am-card" style="padding:0;overflow:hidden;margin-bottom:24px;">
                <div style="height:150px;background:linear-gradient(120deg,#4D36D0 0%,#937AFF 55%,#FF5353 100%);opacity:0.8;"></div>
                <div style="padding:0 28px 26px;margin-top:-44px;">
                    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:16px;">
                        ${renderAvatar(profile.avatar_url, profile.full_name, 96)}
                        <div style="display:flex;gap:10px;flex-wrap:wrap;">
                            ${isSelf ? `
                                <button type="button" id="btn-edit-profile" class="cir-btn cir-btn--primary cir-btn--sm">
                                    ${icons.edit(14)}
                                    <span>Edit Profile</span>
                                </button>
                            ` : `
                                <button type="button" id="btn-follow-toggle" class="cir-btn ${profile.isFollowing ? 'cir-btn--ghost' : 'cir-btn--primary'} cir-btn--sm">
                                    ${icons.userPlus(14)}
                                    <span>${profile.isFollowing ? 'Following' : 'Follow'}</span>
                                </button>
                                <a href="messages.html?to=${encodeURIComponent(profile.id)}" class="cir-btn cir-btn--ghost cir-btn--sm">
                                    ${icons.message(14)}
                                    <span>Message</span>
                                </a>
                            `}
                        </div>
                    </div>

                    <div style="margin-top:14px;">
                        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
                            <h1 style="font-size:30px;font-weight:800;margin:0;">${escapeHtml(profile.full_name)}</h1>
                            ${renderRoleBadge(profile.role)}
                        </div>
                        <p style="color:#d0c9e4;font-size:16px;margin:6px 0;">${escapeHtml(profile.headline || `${profile.year_of_study || ''} • ${profile.faculty || ''}`)}</p>
                        <div style="font-size:13.5px;color:#9c96b2;">
                            ${escapeHtml(profile.faculty || '')} ${profile.department ? `• ${escapeHtml(profile.department)}` : ''} • ${escapeHtml(profile.year_of_study || '')}
                        </div>
                        <div style="display:flex;gap:22px;margin-top:14px;font-size:14px;">
                            <span><strong style="color:#fff;">${Number(profile.stats?.club_count || 0)}</strong> <span style="color:#9c96b2;">Clubs</span></span>
                            <span><strong style="color:#fff;">${Number(profile.stats?.followers || 0)}</strong> <span style="color:#9c96b2;">Followers</span></span>
                            <span><strong style="color:#fff;">${Number(profile.stats?.following || 0)}</strong> <span style="color:#9c96b2;">Following</span></span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="am-grid am-grid-3">
                <div class="am-span-2" style="display:flex;flex-direction:column;gap:22px;">
                    <div class="am-card">
                        <h2 style="font-size:20px;margin-bottom:10px;">About</h2>
                        <p style="color:#b4adc8;margin:0;line-height:1.7;">${escapeHtml(profile.bio || 'No bio added yet.')}</p>
                    </div>

                    <div class="am-card">
                        <h2 style="font-size:20px;margin-bottom:14px;display:flex;align-items:center;gap:8px;">
                            <span style="color:#937AFF;display:inline-flex;">${icons.users(19)}</span>
                            Clubs &amp; Societies (${clubs.length})
                        </h2>
                        ${clubs.length > 0 ? `
                            <div style="display:flex;flex-direction:column;gap:12px;">
                                ${clubs.map((c) => `
                                    <a href="club-detail.html?id=${encodeURIComponent(c.club_id)}" style="display:flex;justify-content:space-between;align-items:center;padding:14px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);">
                                        <div>
                                            <div style="color:#fff;font-weight:700;font-size:16px;">${escapeHtml(c.club_name)}</div>
                                            <div style="color:#937AFF;font-size:13px;">${escapeHtml(c.position_title || c.club_role)} • ${escapeHtml(c.category_name || '')}</div>
                                        </div>
                                        <span class="am-chip am-chip--muted">${Number(c.member_count || 0)} members</span>
                                    </a>
                                `).join('')}
                            </div>
                        ` : `<p style="color:#9c96b2;margin:0;">Not a member of any club yet.</p>`}
                    </div>

                    <div class="am-card">
                        <h2 style="font-size:20px;margin-bottom:14px;">Recent Activity</h2>
                        ${posts.length > 0 ? `
                            <div style="display:flex;flex-direction:column;gap:12px;">
                                ${posts.map((p) => `
                                    <div style="padding:14px;border-radius:14px;background:rgba(255,255,255,0.03);border:1px solid var(--color-border);">
                                        <span class="am-chip" style="margin-bottom:6px;">${escapeHtml(p.post_type)}</span>
                                        ${p.title ? `<div style="color:#fff;font-weight:700;margin-bottom:4px;">${escapeHtml(p.title)}</div>` : ''}
                                        <p style="color:#a8a2bc;font-size:14px;margin:0;">${escapeHtml(p.content)}</p>
                                    </div>
                                `).join('')}
                            </div>
                        ` : `<p style="color:#9c96b2;margin:0;">No public posts yet.</p>`}
                    </div>
                </div>

                <div style="display:flex;flex-direction:column;gap:22px;">
                    <div class="am-card">
                        <h3 style="font-size:18px;margin-bottom:12px;">Skills &amp; Strengths</h3>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;">
                            ${skills.length > 0
                                ? skills.map((sk) => `<span class="am-chip">${escapeHtml(sk)}</span>`).join('')
                                : `<span style="color:#8f89a5;font-size:13.5px;">No skills listed yet.</span>`}
                        </div>
                    </div>

                    ${(profile.github_url || profile.linkedin_url) ? `
                        <div class="am-card" style="display:flex;flex-direction:column;gap:10px;">
                            <h3 style="font-size:18px;margin-bottom:4px;">Links</h3>
                            ${profile.github_url ? `<a href="${escapeHtml(profile.github_url)}" target="_blank" rel="noreferrer" style="color:#937AFF;">GitHub Profile ↗</a>` : ''}
                            ${profile.linkedin_url ? `<a href="${escapeHtml(profile.linkedin_url)}" target="_blank" rel="noreferrer" style="color:#937AFF;">LinkedIn Profile ↗</a>` : ''}
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        document.getElementById('btn-edit-profile')?.addEventListener('click', openEditModal);
        document.getElementById('btn-follow-toggle')?.addEventListener('click', async () => {
            if (!auth.isAuthenticated()) {
                toast.error('Sign in to follow students.');
                window.location.href = 'login.html';
                return;
            }
            try {
                if (profile.isFollowing) {
                    await api.delete(`/users/follow/${profile.id}`);
                    toast.success('Unfollowed.');
                } else {
                    await api.post(`/users/follow/${profile.id}`);
                    toast.success(`Following ${profile.full_name}!`);
                }
                loadProfile();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });
    }

    async function loadProfile() {
        try {
            const res = await api.get(`/users/profile/${profileId}`);
            profile = res.user;
            renderProfile();
        } catch (err) {
            toast.error(getErrMsg(err));
            mount.innerHTML = `<div class="am-card" style="padding:40px;text-align:center;"><h2>Profile not found</h2></div>`;
        }
    }

    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const ok = validateForm(editForm, [
            { id: 'edit-full-name', required: true, minLength: 2, label: 'Full Name' },
            { id: 'edit-github', url: true, label: 'GitHub URL' },
            { id: 'edit-linkedin', url: true, label: 'LinkedIn URL' },
        ]);
        if (!ok) return;
        const payload = {
            full_name: document.getElementById('edit-full-name').value.trim(),
            headline: document.getElementById('edit-headline').value.trim(),
            bio: document.getElementById('edit-bio').value.trim(),
            faculty: profile?.faculty || '',
            department: document.getElementById('edit-department').value.trim(),
            year_of_study: profile?.year_of_study || '1st Year',
            availability: document.getElementById('edit-availability').value,
            skills: document.getElementById('edit-skills').value,
            github_url: document.getElementById('edit-github').value.trim(),
            linkedin_url: document.getElementById('edit-linkedin').value.trim(),
        };
        try {
            await api.put('/users/profile', payload);
            toast.success('Profile updated!');
            closeEditModal();
            await auth.refreshUser();
            await loadProfile();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    loadProfile();
});
