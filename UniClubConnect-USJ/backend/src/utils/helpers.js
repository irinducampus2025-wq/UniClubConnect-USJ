// ============================================================================
//  BACKEND UTILITY HELPERS
//  File: backend/src/utils/helpers.js
// ============================================================================
//  WHY centralize helpers?
//    - Avoids repeating identical parsing logic across 10+ route files.
//    - Fixes a classic MySQL2 / MariaDB pitfall: JSON columns can arrive as
//      either an already-parsed JS Array OR a raw JSON string OR null.
//      Calling JSON.parse() directly on an array throws a runtime crash!
// ============================================================================

/**
 * Safely parse a skills/interests JSON value from MySQL or MariaDB.
 *
 * Expected input  -> '["React","Node.js"]' | ["React"] | "React, UI/UX" | null
 * Expected output -> ["React", "Node.js"] | ["React"] | ["React", "UI/UX"] | []
 *
 * Alternative approach: Store skills in a separate normalized `user_skills`
 * junction table. That's better at 1M+ users, but for a university platform
 * (<10k users), JSON-text arrays keep queries readable and phpMyAdmin friendly.
 */
function parseStringList(value) {
    if (!value) return [];
    if (Array.isArray(value)) {
        return value.map((item) => String(item).trim()).filter(Boolean);
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!trimmed) return [];
        if (trimmed.startsWith('[')) {
            try {
                const parsed = JSON.parse(trimmed);
                if (Array.isArray(parsed)) {
                    return parsed.map((item) => String(item).trim()).filter(Boolean);
                }
            } catch {
                // Fall through to comma-split if string wasn't valid JSON
            }
        }
        return trimmed.split(',').map((item) => item.trim()).filter(Boolean);
    }
    return [];
}

/**
 * Normalize a user-supplied string array before saving into MySQL TEXT column.
 * Strips empty entries, trims whitespace, limits count/length (DoS defense).
 */
function serializeStringList(value, maxItems = 25, maxLen = 40) {
    const arr = parseStringList(value)
        .map((s) => s.slice(0, maxLen))
        .filter((s, idx, self) => s && self.indexOf(s) === idx)
        .slice(0, maxItems);
    return JSON.stringify(arr);
}

/**
 * Safely parse positive integer IDs from URL params (defense against NaN / SQL issues).
 * Expected output: positive integer, or null if invalid.
 */
function parsePositiveInt(val) {
    const n = Number.parseInt(val, 10);
    if (!Number.isFinite(n) || n <= 0) return null;
    return n;
}

/**
 * Strip dangerous URL schemes (e.g., `javascript:alert(1)`) from user-supplied URLs.
 * Only allows http://, https://, or root-relative /uploads/... paths.
 */
function sanitizeUrl(url) {
    if (!url || typeof url !== 'string') return null;
    const trimmed = url.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('/')) return trimmed;
    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return trimmed;
        }
        return null;
    } catch {
        return null;
    }
}

/**
 * Clamp pagination inputs so an attacker can't request ?limit=99999999
 * and crash the MySQL server (Resource Exhaustion / DoS protection).
 */
function parsePagination(query, defaultLimit = 20, maxLimit = 60) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(query.limit, 10) || defaultLimit));
    const offset = (page - 1) * limit;
    return { page, limit, offset };
}

/**
 * Build a public-safe user object (NEVER expose password_hash!).
 */
function formatUserRow(row) {
    if (!row) return null;
    const { password_hash, ...safe } = row;
    return {
        ...safe,
        skills: parseStringList(row.skills),
        interests: parseStringList(row.interests),
    };
}

/**
 * Build a public-safe club object with parsed `needed_skills`.
 */
function formatClubRow(row) {
    if (!row) return null;
    return {
        ...row,
        needed_skills: parseStringList(row.needed_skills),
        member_count: Number(row.member_count || 0),
    };
}

/**
 * Helper to check whether `req.user` can manage a given club (is leader or admin).
 */
async function canManageClub(db, clubId, user) {
    if (!user) return { ok: false, status: 401, message: 'Authentication required.' };
    const [clubs] = await db.query(
        'SELECT id, name, leader_id FROM clubs WHERE id = ? AND is_active = 1',
        [clubId]
    );
    if (clubs.length === 0) {
        return { ok: false, status: 404, message: 'Club not found.' };
    }
    const club = clubs[0];
    if (user.role === 'admin' || club.leader_id === user.id) {
        return { ok: true, club };
    }
    // Also allow active 'leader' or 'moderator' inside memberships
    const [members] = await db.query(
        "SELECT club_role FROM memberships WHERE club_id = ? AND user_id = ? AND status = 'active'",
        [clubId, user.id]
    );
    if (members.length > 0 && ['leader', 'moderator'].includes(members[0].club_role)) {
        return { ok: true, club };
    }
    return { ok: false, status: 403, message: 'Only club leaders or admins can perform this action.' };
}

module.exports = {
    parseStringList,
    serializeStringList,
    parsePositiveInt,
    sanitizeUrl,
    parsePagination,
    formatUserRow,
    formatClubRow,
    canManageClub,
};
