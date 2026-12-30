// ============================================================================
//  DIRECT MESSAGING / MENTORSHIP CHAT CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/messages.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderAvatar } = window.UCC;

    const user = await auth.requireAuth();
    if (!user) return;

    const searchInput = document.getElementById('msg-search');
    const convosMount = document.getElementById('msg-conversations-list');
    const threadPanel = document.getElementById('msg-thread-panel');

    const params = new URLSearchParams(window.location.search);
    const initialPartner = params.get('to') ? Number(params.get('to')) : null;
    const clubContext = params.get('club') ? Number(params.get('club')) : null;

    let conversations = [];
    let partnerId = initialPartner;
    let partnerInfo = null;
    let messages = [];
    let lastRenderedMsgCount = 0;
    let pollTimer = null;

    function renderConversations() {
        const q = searchInput.value.trim().toLowerCase();
        const filtered = conversations.filter((c) => (c.partner_name || '').toLowerCase().includes(q));

        if (!filtered.length) {
            convosMount.innerHTML = `<p style="color:#9c96b2;font-size:13.5px;padding:8px;">No conversations yet. Visit <a href="students.html" style="color:#937AFF;">Talent &amp; Mentors</a> to start chatting!</p>`;
            return;
        }

        convosMount.innerHTML = filtered.map((c) => {
            const active = Number(c.partner_id) === Number(partnerId);
            return `
                <button
                    type="button"
                    data-partner-id="${c.partner_id}"
                    style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:14px;border:1px solid ${active ? '#937AFF' : 'rgba(255,255,255,0.06)'};background:${active ? 'rgba(147,122,255,0.16)' : 'rgba(255,255,255,0.02)'};color:#fff;cursor:pointer;text-align:left;"
                >
                    ${renderAvatar(c.partner_avatar, c.partner_name, 40)}
                    <div style="min-width:0;flex:1;">
                        <div style="font-weight:700;font-size:14px;display:flex;justify-content:space-between;align-items:center;">
                            <span>${escapeHtml(c.partner_name)}</span>
                            ${c.unread_count > 0 ? `<span style="background:#FF5353;color:#fff;font-size:10px;border-radius:999px;padding:1px 6px;">${c.unread_count}</span>` : ''}
                        </div>
                        <div style="font-size:12px;color:#9c96b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                            ${escapeHtml(c.last_message || '')}
                        </div>
                    </div>
                </button>
            `;
        }).join('');
    }

    function renderMessagesBubbleList() {
        return messages.map((m) => {
            const mine = Number(m.sender_id) === Number(user.id);
            const time = new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            return `
                <div style="align-self:${mine ? 'flex-end' : 'flex-start'};max-width:76%;">
                    <div style="padding:11px 16px;border-radius:16px;background:${mine ? 'linear-gradient(135deg,#937AFF,#4D36D0)' : 'rgba(255,255,255,0.08)'};color:#fff;font-size:14.5px;">
                        ${escapeHtml(m.body)}
                    </div>
                    <div style="font-size:11px;color:#7d7890;margin-top:3px;text-align:${mine ? 'right' : 'left'};">${escapeHtml(time)}</div>
                </div>
            `;
        }).join('');
    }

    function renderThreadShell() {
        if (!partnerInfo) {
            threadPanel.innerHTML = `
                <div style="flex:1;display:grid;place-items:center;color:#9c96b2;padding:30px;text-align:center;">
                    Select a conversation or message any student / club leader from their profile.
                </div>
            `;
            return;
        }

        // Preserve input draft if already mounted for same partner
        const existingForm = document.getElementById('msg-send-form');
        const existingPartnerAttr = threadPanel.dataset.renderedPartner;
        if (existingForm && Number(existingPartnerAttr) === Number(partnerInfo.id)) {
            const listEl = document.getElementById('msg-bubble-list');
            if (listEl) {
                listEl.innerHTML = renderMessagesBubbleList();
                if (messages.length !== lastRenderedMsgCount) {
                    listEl.scrollTop = listEl.scrollHeight;
                    lastRenderedMsgCount = messages.length;
                }
            }
            return;
        }

        threadPanel.dataset.renderedPartner = String(partnerInfo.id);
        threadPanel.innerHTML = `
            <div style="padding:16px 22px;border-bottom:1px solid var(--color-border);display:flex;align-items:center;gap:12px;">
                ${renderAvatar(partnerInfo.avatar_url, partnerInfo.full_name, 42)}
                <div>
                    <a href="profile.html?id=${encodeURIComponent(partnerInfo.id)}" style="color:#fff;font-weight:700;">${escapeHtml(partnerInfo.full_name)}</a>
                    <div style="font-size:12.5px;color:#9c96b2;">${escapeHtml(partnerInfo.headline || partnerInfo.faculty || '')}</div>
                </div>
            </div>

            <div id="msg-bubble-list" style="flex:1;padding:20px;overflow-y:auto;display:flex;flex-direction:column;gap:10px;max-height:420px;">
                ${renderMessagesBubbleList()}
            </div>

            <form id="msg-send-form" style="padding:14px;border-top:1px solid var(--color-border);display:flex;gap:10px;">
                <input id="msg-text-input" class="am-input" placeholder="Type your message..." autocomplete="off" />
                <button type="submit" class="cir-btn cir-btn--primary cir-btn--sm">
                    ${icons.send(14)} <span>Send</span>
                </button>
            </form>
        `;

        const listEl = document.getElementById('msg-bubble-list');
        if (listEl) {
            listEl.scrollTop = listEl.scrollHeight;
            lastRenderedMsgCount = messages.length;
        }

        document.getElementById('msg-send-form')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('msg-text-input');
            const body = (input?.value || '').trim();
            if (!body || !partnerId) return;
            try {
                const res = await api.post('/messages', {
                    receiver_id: partnerId,
                    club_id: clubContext,
                    body,
                });
                messages.push(res.data);
                input.value = '';
                renderThreadShell();
                loadConversations();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });
    }

    async function loadThread(pid) {
        if (!pid) return;
        try {
            const res = await api.get(`/messages/thread/${pid}`);
            partnerInfo = res.partner;
            messages = res.messages || [];
            renderThreadShell();
            auth.refreshBadges();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    }

    function startThreadPolling(pid) {
        if (pollTimer) clearInterval(pollTimer);
        if (!pid) return;
        loadThread(pid);
        pollTimer = setInterval(() => loadThread(pid), 5000);
    }

    async function loadConversations() {
        try {
            const res = await api.get('/messages/conversations');
            conversations = res.conversations || [];
            if (!partnerId && conversations.length > 0) {
                partnerId = conversations[0].partner_id;
                startThreadPolling(partnerId);
            }
            renderConversations();
        } catch {
            // silent
        }
    }

    searchInput.addEventListener('input', renderConversations);
    convosMount.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-partner-id]');
        if (!btn) return;
        partnerId = Number(btn.dataset.partnerId);
        lastRenderedMsgCount = 0;
        renderConversations();
        startThreadPolling(partnerId);
    });

    await loadConversations();
    if (partnerId) {
        startThreadPolling(partnerId);
    }
});
