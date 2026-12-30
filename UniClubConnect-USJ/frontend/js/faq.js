// ============================================================================
//  INTERACTIVE FAQ ACCORDION CONTROLLER (Pure Vanilla JS)
//  File: frontend/js/faq.js
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
    const { icons, escapeHtml } = window.UCC;

    const FAQS = [
        {
            q: 'How does skill-based Club & Project Matching work on UniTalent USJ?',
            a: 'Add your skills on your student profile (e.g. JavaScript, Node.js, MySQL, UI/UX, Robotics). On the Projects page, UniTalent calculates your live Skill Match % against every project’s required skills so you can join teams in one click or launch your own project to recruit teammates.',
        },
        {
            q: 'How do students join a club or society on UniTalent USJ?',
            a: 'Browse clubs by category on the Clubs page. Open clubs let you join instantly with one click. Application-required clubs let you submit a short join request with your preferred team — club leaders approve or decline it right from their dashboard, updating the member count automatically.',
        },
        {
            q: 'Can other students see which clubs I belong to?',
            a: 'Yes! Every student profile automatically highlights your active club memberships, roles, skills, faculty, and public posts so peers and society leaders can discover your campus involvement.',
        },
        {
            q: 'How do club leaders recruit students and manage their committee?',
            a: 'Inside the Club Leader Dashboard, leaders can filter the student talent pool by skills, faculty, year, or mentorship status, send direct join invitations, review applications, and manage committee rosters (President, Secretary, Treasurer, and Leads).',
        },
        {
            q: 'Can experienced students mentor 1st-year students directly?',
            a: 'Absolutely! Students can post mentorship questions in the Social Feed under the "Q&A" tag AND chat one-on-one through the Messages inbox to share real advice and club experience.',
        },
        {
            q: 'How can a club leader register a society or update social & join links?',
            a: 'Sign in with a Club Leader account and open the Club Leader Dashboard. You can launch a new society or update your club’s faculty scope, official Join Form, WhatsApp Community, Instagram, and LinkedIn links anytime—or reach out to our team via the Contact page.',
        },
        {
            q: 'How is my account and campus data protected?',
            a: 'Passwords are encrypted before storage and never kept in plaintext. Sessions use secure authentication tokens, strict role-based permissions ensure only authorized club leaders can manage society rosters, and every input is validated and protected against unauthorized access.',
        },
    ];

    const mount = document.getElementById('faq-accordion');
    let openIdx = 0;

    function render() {
        mount.innerHTML = FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return `
                <div class="am-card am-faq-item ${isOpen ? 'open' : ''}" style="padding:0;overflow:hidden;">
                    <button
                        type="button"
                        data-faq-idx="${idx}"
                        aria-expanded="${isOpen}"
                        style="width:100%;background:transparent;border:0;color:#fff;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;gap:16px;cursor:pointer;text-align:left;font-family:var(--font-secondary);font-size:17.5px;font-weight:700;"
                    >
                        <span>${escapeHtml(item.q)}</span>
                        <span class="am-faq-chevron">${icons.chevronDown(20)}</span>
                    </button>
                    <div class="am-faq-body">
                        <div style="padding:0 24px 22px;color:#aca6c2;font-size:15px;line-height:1.7;">
                            ${escapeHtml(item.a)}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    mount.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-faq-idx]');
        if (!btn) return;
        const idx = Number(btn.dataset.faqIdx);
        openIdx = openIdx === idx ? -1 : idx;
        render();
    });

    render();
});
