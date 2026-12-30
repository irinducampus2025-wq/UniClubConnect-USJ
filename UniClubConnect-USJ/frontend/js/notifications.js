// ============================================================================
//  NOTIFICATIONS CENTER CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/notifications.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const { api, auth, icons, toast, escapeHtml, getErrMsg, renderLoader, formatDateTime } = window.UCC;

    const mount = document.getElementById('notifications-mount');
    mount.innerHTML = renderLoader('Loading notifications...');

    const user = await auth.requireAuth();
    if (!user) return;

    let items = [];

    function render() {
        mount.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:24px;flex-wrap:wrap;gap:12px;">
                <h1 style="font-size:30px;font-weight:800;margin:0;display:flex;align-items:center;gap:10px;">
                    <span style="color:#937AFF;display:inline-flex;">${icons.bell(26)}</span>
                    Notifications
                </h1>
                ${items.length > 0 ? `
                    <button type="button" id="btn-mark-all" class="cir-btn cir-btn--ghost cir-btn--sm">
                        ${icons.checkCircle(15)} <span>Mark All Read</span>
                    </button>
                ` : ''}
            </div>

            ${items.length === 0 ? `
                <div class="am-card" style="text-align:center;color:#9c96b2;padding:48px;">You're all caught up! No notifications yet.</div>
            ` : `
                <div style="display:flex;flex-direction:column;gap:10px;">
                    ${items.map((n) => `
                        <div class="am-card" style="padding:16px;${n.is_read ? '' : 'border-color:rgba(147,122,255,0.48);'}">
                            <div style="color:#fff;font-size:15px;">${escapeHtml(n.message)}</div>
                            <div style="font-size:12px;color:#8f89a5;margin-top:4px;">${escapeHtml(formatDateTime(n.created_at))}</div>
                        </div>
                    `).join('')}
                </div>
            `}
        `;

        document.getElementById('btn-mark-all')?.addEventListener('click', async () => {
            try {
                await api.put('/notifications/read-all');
                items = items.map((n) => ({ ...n, is_read: 1 }));
                render();
                auth.refreshBadges();
                toast.success('All marked as read.');
            } catch (err) {
                toast.error(getErrMsg(err));
            }
        });
    }

    try {
        const res = await api.get('/notifications');
        items = res.notifications || [];
        render();
    } catch (err) {
        toast.error(getErrMsg(err));
    }
});
