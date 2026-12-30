// ============================================================================
//  AUTHENTICATION & AUTHORIZATION MIDDLEWARE (RBAC)
//  File: backend/src/middleware/auth.js
// ============================================================================
//  SECURITY ARCHITECTURE:
//    1. Extracts JWT from EITHER `Authorization: Bearer <token>` header
//       OR the secure `HttpOnly` cookie (`ucc_token`).
//       WHY support both? HttpOnly cookies resist XSS token theft in browsers,
//       while Bearer headers make API testing (Postman/curl/mobile) easy!
//    2. Calls `jwt.verify()` (NOT `jwt.decode()`!) to verify the HMAC-SHA256
//       signature and expiration claim against `process.env.JWT_SECRET`.
//    3. Re-fetches the user from MySQL on every protected request so banned
//       accounts or role changes take effect IMMEDIATELY (not 7 days later).
//    4. Never selects or attaches `password_hash` to `req.user`.
//
//  ALTERNATIVE APPROACH: Server-side sessions stored in Redis.
//    - Pros: Instant revocation without extra DB lookup.
//    - Cons: Requires installing & running Redis separately.
//    - Our choice (JWT + MySQL check): Zero extra infra for students running
//      XAMPP/phpMyAdmin while still supporting immediate ban/role enforcement!
// ============================================================================

const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { formatUserRow } = require('../utils/helpers');

const USER_SAFE_COLS = `
    id, full_name, email, role, student_index, faculty, department,
    year_of_study, headline, avatar_url, bio, skills, interests,
    availability, phone, linkedin_url, github_url, contact_preference,
    is_active, is_verified, created_at
`;

function extractToken(req) {
    // Priority 1: Authorization Bearer header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
        return authHeader.slice(7).trim();
    }
    // Priority 2: HttpOnly cookie set at login/register
    if (req.cookies && req.cookies.ucc_token) {
        return req.cookies.ucc_token;
    }
    return null;
}

/**
 * authenticateToken — Blocks unauthenticated requests with HTTP 401.
 */
const authenticateToken = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({
            message: 'Authentication required. Please log in to continue.',
        });
    }

    try {
        // Verify HMAC signature + expiry using secret from .env
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Fetch fresh user profile (parameterized query prevents SQL Injection)
        const [rows] = await db.query(
            `SELECT ${USER_SAFE_COLS} FROM users WHERE id = ?`,
            [decoded.userId]
        );

        if (rows.length === 0 || !rows[0].is_active) {
            return res.status(401).json({
                message: 'Your account is inactive or no longer exists.',
            });
        }

        // Attach safe user object to request for downstream route handlers
        req.user = formatUserRow(rows[0]);
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ message: 'Session expired. Please log in again.' });
        }
        return res.status(401).json({ message: 'Invalid authentication token.' });
    }
};

/**
 * authorizeRoles — Role-Based Access Control (RBAC) middleware factory.
 * Usage: router.get('/admin/users', authenticateToken, authorizeRoles('admin'), handler)
 * Returns HTTP 403 Forbidden (NOT 401) because the user IS logged in, just lacks rights.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
            message: 'You do not have permission to perform this action.',
        });
    }
    return next();
};

/**
 * optionalAuth — Attaches req.user if a valid token is present,
 * otherwise silently proceeds as a guest (req.user = null).
 * Ideal for public pages (Club list, Social Feed, Profiles) that show extra
 * buttons/status (like "Already joined" or "Liked") for signed-in users.
 */
const optionalAuth = async (req, res, next) => {
    const token = extractToken(req);
    req.user = null;

    if (!token) return next();

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const [rows] = await db.query(
            `SELECT ${USER_SAFE_COLS} FROM users WHERE id = ? AND is_active = 1`,
            [decoded.userId]
        );
        if (rows.length > 0) {
            req.user = formatUserRow(rows[0]);
        }
    } catch {
        // Invalid/expired token on optional route -> treat as anonymous guest
        req.user = null;
    }
    return next();
};

/**
 * Shared cookie options for setting the HttpOnly JWT cookie.
 */
function getAuthCookieOptions() {
    const isProd = process.env.NODE_ENV === 'production';
    return {
        httpOnly: true,                 // Inaccessible to document.cookie (XSS defense!)
        secure: isProd,                 // HTTPS-only in production
        sameSite: isProd ? 'strict' : 'lax', // CSRF mitigation
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
        path: '/',
    };
}

module.exports = {
    authenticateToken,
    authorizeRoles,
    optionalAuth,
    getAuthCookieOptions,
    USER_SAFE_COLS,
};
