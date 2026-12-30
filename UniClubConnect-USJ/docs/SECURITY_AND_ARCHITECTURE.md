# Security & Architecture Guide — UniTalent USJ (`unitalent-club-project-matching`)

## 1. How Plain HTML/CSS/JS ↔ Node.js (Express) ↔ MySQL (phpMyAdmin) Communicate

```
[ HTML5 + CSS3 + Bootstrap 5 + Vanilla JS Frontend ]  (http://localhost:5050 or Live Server :5500)
        │  Native fetch() HTTP/JSON Request + HttpOnly Cookie / Authorization Bearer JWT
        ▼
[ Node.js + Express.js API ]                          (http://localhost:5050/api — 15 Routers / 75 Routes)
        │  1. Helmet security headers + Content-Security-Policy (script-src 'self')
        │  2. CORS origin whitelist
        │  3. express.json({ limit: '5mb' })
        │  4. xss-clean sanitization
        │  5. express-rate-limit brute-force protection
        │  6. authenticateToken (JWT verify + fresh DB user check)
        │  7. authorizeRoles / canManageClub (RBAC / IDOR defense)
        │  8. express-validator input validation
        ▼
[ MySQL2 Connection Pool ]              Parameterized Queries (?) + ACID Transactions
        │
        ▼
[ MySQL / MariaDB ]                     20 InnoDB Tables (`unitalent_db` via XAMPP phpMyAdmin)
```

## 2. Why Pure HTML5 + CSS3 + Vanilla JavaScript?

| Aspect | Advantage in Our Architecture |
| --- | --- |
| **Zero Build Step & Fast Load** | Opens immediately with zero `node_modules` or bundler overhead on the frontend. |
| **Clean Multi-Page Semantic HTML** | Every feature (`index.html`, `clubs.html`, `dashboard.html`, etc.) has clear, readable HTML5 markup. |
| **Modular Vanilla JS Architecture** | Shared `js/api.js`, `js/ui.js`, and `js/auth.js` eliminate duplication across all 17 pages (including `projects.html`). |
| **Smooth Native Animations** | CSS3 transitions, `IntersectionObserver` scroll reveals, scroll-driven 3D perspective transforms, and HTML5 `<canvas>` particles run at 60 FPS without heavy JS libraries. |
| **Strict XSS Protection** | All dynamic values pass through `UCC.escapeHtml()` before DOM insertion, paired with CSP `script-src 'self'` (zero inline event handlers). |

## 3. Software Security Checklist Implemented

1. **Password Hashing (`bcryptjs`, cost 10):** Plaintext passwords are never stored.
2. **JWT Authentication + HttpOnly Cookies:** Tokens are HMAC-SHA256 signed with `JWT_SECRET` from `.env` and stored in `HttpOnly`, `SameSite` cookies.
3. **Fresh User Lookup in Middleware:** `authenticateToken` re-checks `users.is_active` and `role` in MySQL on every protected request.
4. **Role-Based Access Control (RBAC) & IDOR Protection:**
   - `/api/admin/*` strictly requires `role === 'admin'`.
   - Club editing, join-request approvals, event CRUD, and committee CRUD call `canManageClub()`.
   - Users can only edit/delete their own posts/comments and read their own direct chat threads.
5. **SQL Injection Prevention:** 100% parameterized queries (`?` placeholders) via `mysql2` pool.
6. **Mass-Assignment Defense:** `PUT /api/users/profile`, `PUT /api/committee/:id`, and `PUT /api/clubs/:id` explicitly whitelist allowed fields. Self-registration blocks `role: 'admin'`.
7. **XSS Defense:** Frontend `escapeHtml()` + Helmet CSP (`script-src 'self'`) + backend `xss-clean` + `sanitizeUrl()` blocking `javascript:` links.
8. **HTTP Hardening & DoS Defense:** `helmet()`, CORS whitelist, payload size limits (`5mb`), `express-rate-limit` (30 auth attempts / 15 min), and pagination clamping.
9. **ACID Transactions:** Approving join requests, accepting invitations, event RSVPs, and post likes execute inside `beginTransaction()` / `commit()` / `rollback()`.
10. **Safe Error Handling:** Production mode hides stack traces and SQL internals from API responses.
