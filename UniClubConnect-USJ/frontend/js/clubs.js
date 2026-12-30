// ============================================================================
//  CLUBS DIRECTORY CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/clubs.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { api, auth, icons, toast, escapeHtml, resolveAssetUrl, getErrMsg, renderLoader, renderEmptyState } = window.UCC;

    const searchInput = document.getElementById('clubs-search');
    const facultySelect = document.getElementById('clubs-faculty');
    const channelSelect = document.getElementById('clubs-channel');
    const openOnlyCheckbox = document.getElementById('clubs-open-only');
    const sortSelect = document.getElementById('clubs-sort');
    const categoriesWrap = document.getElementById('clubs-categories');
    const countBadgeEl = document.getElementById('clubs-count-badge');
    const resultsMount = document.getElementById('clubs-results');

    let categories = [];
    let clubs = [];
    let selectedCategory = '';
    let debounceTimer = null;

    function renderSocialStrip(club) {
        const items = [];
        if (club.join_form_url) {
            items.push(`<a href="${escapeHtml(club.join_form_url)}" target="_blank" rel="noopener noreferrer" class="am-chip am-chip--emerald" style="font-size:11.5px;padding:3px 9px;gap:4px;" title="Open Official Join Form">${icons.externalLink(12)} Join Form</a>`);
        }
        if (club.social_whatsapp) {
            items.push(`<a href="${escapeHtml(club.social_whatsapp)}" target="_blank" rel="noopener noreferrer" class="am-icon-circle" style="width:28px;height:28px;color:#22c55e;border-color:rgba(34,197,94,0.35);" title="WhatsApp Community">${icons.whatsapp(13)}</a>`);
        }
        if (club.social_instagram) {
            items.push(`<a href="${escapeHtml(club.social_instagram)}" target="_blank" rel="noopener noreferrer" class="am-icon-circle" style="width:28px;height:28px;color:#f472b6;border-color:rgba(244,114,182,0.35);" title="Instagram">${icons.instagram(13)}</a>`);
        }
        if (club.social_linkedin) {
            items.push(`<a href="${escapeHtml(club.social_linkedin)}" target="_blank" rel="noopener noreferrer" class="am-icon-circle" style="width:28px;height:28px;color:#38bdf8;border-color:rgba(56,189,248,0.35);" title="LinkedIn">${icons.linkedin(13)}</a>`);
        }
        if (!items.length) return '';
        return `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:14px;">${items.join('')}</div>`;
    }

    function renderCategories() {
        categoriesWrap.innerHTML = [
            `<button type="button" data-cat="" class="cir-tabs__t am-filter-pill ${selectedCategory === '' ? 'active' : ''}">All Categories</button>`,
            ...categories.map((cat) => {
                const active = selectedCategory === String(cat.id);
                return `<button type="button" data-cat="${escapeHtml(cat.id)}" class="cir-tabs__t am-filter-pill ${active ? 'active' : ''}">${escapeHtml(cat.name)}</button>`;
            }),
        ].join('');
    }

    function renderClubs() {
        if (!clubs.length) {
            resultsMount.innerHTML = renderEmptyState(
                'No matching clubs found',
                'Try clearing your search or switching category filters.',
                `<button type="button" id="reset-club-filters" class="cir-btn cir-btn--ghost"><span>Reset Filters</span>${icons.arrowUpRight(16)}</button>`
            );
            document.getElementById('reset-club-filters')?.addEventListener('click', () => {
                searchInput.value = '';
                selectedCategory = '';
                if (facultySelect) facultySelect.value = '';
                if (channelSelect) channelSelect.value = '';
                openOnlyCheckbox.checked = false;
                renderCategories();
                loadClubs();
            });
            return;
        }

        resultsMount.innerHTML = `
            <div class="am-grid am-grid-3">
                ${clubs.map((club, idx) => {
                    const cover = escapeHtml(resolveAssetUrl(club.cover_image_url, `images/slider/slide-${(idx % 4) + 1}.jpg`));
                    const summary = club.tagline || (club.description ? club.description.slice(0, 110) : '');
                    const skills = Array.isArray(club.needed_skills) ? club.needed_skills.slice(0, 3) : [];
                    const shortLoc = club.location ? club.location.split(',')[0] : '';
                    return `
                        <div class="am-card am-card-lift" style="padding:0;overflow:hidden;display:flex;flex-direction:column;">
                            <div style="height:175px;position:relative;">
                                <img src="${cover}" alt="${escapeHtml(club.name)}" data-fallback="images/usj/usj-entrance.jpg" style="width:100%;height:100%;object-fit:cover;" />
                                <div style="position:absolute;inset:0;background:linear-gradient(180deg,transparent 25%,rgba(9,10,21,0.96) 100%);"></div>
                                <span class="am-chip" style="position:absolute;top:12px;left:12px;backdrop-filter:blur(10px);background:rgba(11,12,23,0.78);color:#e9e1ff;border-color:rgba(147,122,255,0.45);">${escapeHtml(club.category_name || 'Society')}</span>
                                <button
                                    type="button"
                                    data-save-club="${club.id}"
                                    title="${club.is_saved ? 'Remove bookmark' : 'Save club'}"
                                    style="position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:50%;background:${club.is_saved ? '#937AFF' : 'rgba(11,12,23,0.6)'};border:1px solid rgba(255,255,255,0.2);color:#fff;display:grid;place-items:center;cursor:pointer;"
                                >
                                    ${icons.bookmark(15)}
                                </button>
                                <span class="am-chip am-chip--muted" style="position:absolute;bottom:10px;left:12px;font-size:11px;backdrop-filter:blur(10px);background:rgba(11,12,23,0.72);">${escapeHtml(club.faculty_scope || 'All Faculties')}</span>
                            </div>

                            <div style="padding:20px;flex:1;display:flex;flex-direction:column;">
                                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                                    <span class="am-chip ${club.membership_type === 'open' ? 'am-chip--emerald' : 'am-chip--muted'}">
                                        ${club.membership_type === 'open' ? 'Open Join' : 'Application'}
                                    </span>
                                    <span style="font-size:12.5px;color:#facc15;display:inline-flex;align-items:center;gap:4px;">
                                        ${icons.star(13)} ${Number(club.avg_rating || 0).toFixed(1)}
                                    </span>
                                </div>

                                <h3 style="font-size:18.5px;margin-bottom:6px;line-height:1.3;">${escapeHtml(club.name)}</h3>
                                <p style="color:#9c96b2;font-size:13.5px;margin-bottom:12px;flex:1;">${escapeHtml(summary)}</p>

                                ${skills.length > 0 ? `
                                    <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
                                        ${skills.map((sk) => `<span class="am-chip am-chip--muted">${escapeHtml(sk)}</span>`).join('')}
                                    </div>
                                ` : ''}

                                ${renderSocialStrip(club)}

                                <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.06);padding-top:12px;">
                                    <div style="font-size:12.5px;color:#bcb5d1;display:flex;align-items:center;gap:10px;">
                                        <span style="display:inline-flex;align-items:center;gap:4px;">${icons.users(13)} ${Number(club.member_count || 0)}</span>
                                        ${shortLoc ? `<span style="display:inline-flex;align-items:center;gap:3px;">${icons.mapPin(12)} ${escapeHtml(shortLoc)}</span>` : ''}
                                    </div>
                                    <a href="club-detail.html?id=${encodeURIComponent(club.id)}" class="cir-btn cir-btn--primary cir-btn--sm">
                                        <span>View</span>
                                        ${icons.arrowUpRight(15)}
                                    </a>
                                </div>
                            </div>
                        </div>
                    `;
                }).join('')}
            </div>
        `;
    }

    async function loadClubs() {
        resultsMount.innerHTML = renderLoader('Loading USJ clubs & societies...');
        try {
            const params = { sort: sortSelect.value, limit: 40 };
            if (searchInput.value.trim()) params.search = searchInput.value.trim();
            if (selectedCategory) params.category = selectedCategory;
            if (facultySelect?.value) params.faculty = facultySelect.value;
            if (channelSelect?.value) params.channel = channelSelect.value;
            if (openOnlyCheckbox.checked) params.membership_type = 'open';

            const res = await api.get('/clubs', params);
            clubs = res.clubs || [];
            if (countBadgeEl) {
                const total = res.pagination?.total ?? clubs.length;
                countBadgeEl.textContent = `${total} ${total === 1 ? 'Society' : 'Societies'} Found`;
            }
            renderClubs();
        } catch (err) {
            toast.error(getErrMsg(err));
            resultsMount.innerHTML = renderEmptyState('Unable to load clubs', getErrMsg(err));
        }
    }

    function scheduleLoad() {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadClubs, 200);
    }

    // Load categories
    api.get('/categories')
        .then((res) => {
            categories = res.categories || [];
            renderCategories();
        })
        .catch(() => {});

    categoriesWrap.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-cat]');
        if (!btn) return;
        selectedCategory = btn.dataset.cat;
        renderCategories();
        loadClubs();
    });

    resultsMount.addEventListener('click', async (e) => {
        const saveBtn = e.target.closest('[data-save-club]');
        if (!saveBtn) return;
        const clubId = Number(saveBtn.dataset.saveClub);
        await auth.verifySession();
        if (!auth.isAuthenticated()) {
            toast.error('Please sign in to bookmark clubs.');
            return;
        }
        try {
            const res = await api.post(`/clubs/${clubId}/save`);
            clubs = clubs.map((c) => (c.id === clubId ? { ...c, is_saved: res.saved } : c));
            renderClubs();
            toast.success(res.message || 'Updated bookmark.');
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    searchInput.addEventListener('input', scheduleLoad);
    facultySelect?.addEventListener('change', loadClubs);
    channelSelect?.addEventListener('change', loadClubs);
    openOnlyCheckbox.addEventListener('change', loadClubs);
    sortSelect.addEventListener('change', loadClubs);

    loadClubs();
});
