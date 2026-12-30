// ============================================================================
//  CAMPUS EVENTS & LIVE RSVP CONTROLLER (Pure Vanilla JS — Search/Filter/Sort)
//  File: frontend/js/events.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderLoader, renderEmptyState, formatDateTime } = window.UCC;

    const searchInput = document.getElementById('events-search');
    const modeSelect = document.getElementById('events-mode');
    const sortSelect = document.getElementById('events-sort');
    const resultsMount = document.getElementById('events-results');

    let events = [];
    let debounceTimer = null;

    function getFilteredSortedEvents() {
        const mode = modeSelect?.value || '';
        const sort = sortSelect?.value || 'soonest';
        let list = mode ? events.filter((ev) => ev.event_mode === mode) : [...events];
        if (sort === 'popular') {
            list.sort((a, b) => Number(b.rsvp_count || 0) - Number(a.rsvp_count || 0));
        } else {
            list.sort((a, b) => new Date(a.event_date) - new Date(b.event_date));
        }
        return list;
    }

    function renderEvents() {
        const visible = getFilteredSortedEvents();
        if (!visible.length) {
            resultsMount.innerHTML = renderEmptyState('No events found', 'Try adjusting your search or mode filter.');
            return;
        }

        resultsMount.innerHTML = `
            <div class="am-grid am-grid-2">
                ${visible.map((ev) => `
                    <div class="am-card am-card-lift" style="display:flex;flex-direction:column;gap:12px;">
                        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                            <span class="am-chip">${escapeHtml(ev.category || 'Workshop')}</span>
                            <span class="am-chip am-chip--muted">${escapeHtml((ev.event_mode || 'in_person').replace('_', ' '))}</span>
                        </div>
                        <h2 style="font-size:22px;margin:0;">${escapeHtml(ev.title)}</h2>
                        <a href="club-detail.html?id=${encodeURIComponent(ev.club_id)}" style="color:#937AFF;font-size:13.5px;font-weight:600;">Hosted by ${escapeHtml(ev.club_name)} →</a>
                        <p style="color:#a8a2bc;font-size:14.5px;flex:1;margin:0;">${escapeHtml(ev.description)}</p>
                        <div style="display:flex;gap:16px;flex-wrap:wrap;font-size:13px;color:#d0c9e4;">
                            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="color:#937AFF;display:inline-flex;">${icons.calendar(15)}</span> ${escapeHtml(formatDateTime(ev.event_date))}</span>
                            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="color:#937AFF;display:inline-flex;">${icons.mapPin(15)}</span> ${escapeHtml(ev.location)}</span>
                            <span style="display:inline-flex;align-items:center;gap:6px;"><span style="color:#937AFF;display:inline-flex;">${icons.users(15)}</span> ${Number(ev.rsvp_count || 0)} / ${Number(ev.capacity || 100)}</span>
                        </div>
                        <div style="margin-top:6px;">
                            <button
                                type="button"
                                data-rsvp-id="${ev.id}"
                                class="cir-btn ${ev.is_rsvped ? 'cir-btn--ghost' : 'cir-btn--primary'} cir-btn--sm"
                            >
                                <span>${ev.is_rsvped ? '✓ Going (Cancel RSVP)' : 'Reserve Seat (RSVP)'}</span>
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    }

    async function loadEvents() {
        resultsMount.innerHTML = renderLoader('Loading upcoming events...');
        try {
            const params = searchInput.value.trim() ? { search: searchInput.value.trim() } : {};
            const res = await api.get('/events', params);
            events = res.events || [];
            renderEvents();
        } catch (err) {
            toast.error(getErrMsg(err));
            resultsMount.innerHTML = renderEmptyState('Unable to load events', getErrMsg(err));
        }
    }

    searchInput.addEventListener('input', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(loadEvents, 200);
    });
    modeSelect?.addEventListener('change', renderEvents);
    sortSelect?.addEventListener('change', renderEvents);

    resultsMount.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-rsvp-id]');
        if (!btn) return;
        const eventId = Number(btn.dataset.rsvpId);
        await auth.verifySession();
        if (!auth.isAuthenticated()) {
            toast.error('Please sign in to RSVP.');
            window.location.href = 'login.html';
            return;
        }
        try {
            const res = await api.post(`/events/${eventId}/rsvp`);
            events = events.map((ev) => (ev.id === eventId ? { ...ev, is_rsvped: res.is_rsvped, rsvp_count: res.rsvp_count } : ev));
            renderEvents();
            toast.success(res.message || 'RSVP updated!');
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    loadEvents();
});
