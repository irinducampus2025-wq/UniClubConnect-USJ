// ============================================================================
//  USER & STUDENT NETWORKING ROUTES
//  File: backend/src/routes/users.js
// ============================================================================
//  Handles:
//    - GET  /api/users/students       — Categorized student talent & mentor directory
//    - GET  /api/users/profile/:id    — LinkedIn-style public profile (shows clubs!)
//    - PUT  /api/users/profile        — Update own profile (strict field whitelist!)
//    - PUT  /api/users/password       — Change password safely with bcrypt re-verify
//    - POST /api/users/follow/:id     — Follow another student or leader
//    - DELETE /api/users/follow/:id   — Unfollow
//
//  SECURITY:
//    - Field whitelist on PUT /profile blocks mass-assignment (cannot send role='admin'!)
//    - Parameterized queries (?) everywhere prevent SQL Injection.
//    - `LIKE` skill filter works cleanly on BOTH MariaDB (phpMyAdmin/XAMPP) AND MySQL 8!
// ============================================================================

const express = require('express');
const bcrypt = require('bcryptjs');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, optionalAuth, USER_SAFE_COLS } = require('../middleware/auth');
const {
    formatUserRow,
    parsePositiveInt,
    parsePagination,
    serializeStringList,
    sanitizeUrl,
} = require('../utils/helpers');

const router = express.Router();

// GET /api/users/students — Browse & filter categorized students (for recruitment & mentorship)
router.get('/students', optionalAuth, async (req, res, next) => {
    const { search, skill, faculty, year, availability, role } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 24, 60);

    try {
        let where = 'WHERE u.is_active = 1';
        const params = [];

        if (role && ['student', 'club_leader'].includes(role)) {
            where += ' AND u.role = ?';
            params.push(role);
        } else {
            where += " AND u.role IN ('student', 'club_leader')";
        }

        if (search) {
            const like = `%${search.trim()}%`;
            where += ' AND (u.full_name LIKE ? OR u.headline LIKE ? OR u.bio LIKE ? OR u.skills LIKE ? OR u.department LIKE ?)';
            params.push(like, like, like, like, like);
        }

        if (skill) {
            // MariaDB & MySQL 8 compatible case-insensitive skill search
            where += ' AND LOWER(COALESCE(u.skills, "")) LIKE ?';
            params.push(`%${skill.trim().toLowerCase()}%`);
        }

        if (faculty) {
            where += ' AND u.faculty = ?';
            params.push(faculty);
        }

        if (year) {
            where += ' AND u.year_of_study = ?';
            params.push(year);
        }

        if (availability) {
            where += ' AND u.availability = ?';
            params.push(availability);
        }

        const [countRows] = await db.query(`SELECT COUNT(*) AS total FROM users u ${where}`, params);
        const total = countRows[0].total;

        const [rows] = await db.query(
            `SELECT u.id, u.full_name, u.role, u.faculty, u.department, u.year_of_study,
                    u.headline, u.avatar_url, u.bio, u.skills, u.interests, u.availability,
                    u.is_verified, u.created_at
             FROM users u
             ${where}
             ORDER BY u.role = 'club_leader' DESC, u.availability = 'mentor_available' DESC, u.created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        // Attach active club memberships so cards immediately display which clubs each student belongs to!
        const userIds = rows.map((r) => r.id);
        let clubMap = {};
        if (userIds.length > 0) {
            const placeholders = userIds.map(() => '?').join(',');
            const [memberships] = await db.query(
                `SELECT m.user_id, m.club_id, m.club_role, m.position_title, c.name AS club_name, cat.accent AS accent
                 FROM memberships m
                 JOIN clubs c ON m.club_id = c.id
                 JOIN categories cat ON c.category_id = cat.id
                 WHERE m.user_id IN (${placeholders}) AND m.status = 'active'`,
                userIds
            );
            for (const m of memberships) {
                if (!clubMap[m.user_id]) clubMap[m.user_id] = [];
                clubMap[m.user_id].push(m);
            }
        }

        const students = rows.map((r) => ({
            ...formatUserRow(r),
            clubs: clubMap[r.id] || [],
        }));

        res.json({
            students,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                hasNext: page * limit < total,
            },
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/users/profile/:id — LinkedIn-style student/leader profile showing joined clubs + posts
router.get('/profile/:id', optionalAuth, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid user ID.' });

    try {
        const [users] = await db.query(
            `SELECT ${USER_SAFE_COLS} FROM users WHERE id = ? AND is_active = 1`,
            [id]
        );
        if (users.length === 0) return res.status(404).json({ message: 'User not found.' });

        const user = formatUserRow(users[0]);

        // Hide private email/phone from anonymous visitors unless they prefer email/chat
        const isSelf = req.user && req.user.id === id;
        if (!isSelf && !req.user) {
            delete user.phone;
        }

        const [clubs] = await db.query(
            `SELECT m.id, m.club_id, m.club_role, m.position_title, m.joined_at,
                    c.name AS club_name, c.tagline AS club_tagline, c.logo_url AS club_logo,
                    c.member_count, cat.name AS category_name, cat.accent AS category_accent
             FROM memberships m
             JOIN clubs c ON m.club_id = c.id
             JOIN categories cat ON c.category_id = cat.id
             WHERE m.user_id = ? AND m.status = 'active' AND c.is_active = 1
             ORDER BY m.joined_at DESC`,
            [id]
        );

        const [posts] = await db.query(
            `SELECT p.id, p.title, p.content, p.post_type, p.like_count, p.comment_count, p.created_at,
                    c.id AS club_id, c.name AS club_name
             FROM posts p
             LEFT JOIN clubs c ON p.club_id = c.id
             WHERE p.user_id = ? AND p.is_active = 1 AND p.visibility = 'public'
             ORDER BY p.created_at DESC LIMIT 12`,
            [id]
        );

        const [[followerCount]] = await db.query('SELECT COUNT(*) AS count FROM follows WHERE following_id = ?', [id]);
        const [[followingCount]] = await db.query('SELECT COUNT(*) AS count FROM follows WHERE follower_id = ?', [id]);

        let isFollowing = false;
        if (req.user && req.user.id !== id) {
            const [fRows] = await db.query(
                'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?',
                [req.user.id, id]
            );
            isFollowing = fRows.length > 0;
        }

        res.json({
            user: {
                ...user,
                clubs,
                posts,
                stats: {
                    followers: followerCount.count,
                    following: followingCount.count,
                    club_count: clubs.length,
                    post_count: posts.length,
                },
                isFollowing,
            },
        });
    } catch (err) {
        next(err);
    }
});

// PUT /api/users/profile — Update OWN profile with explicit whitelist
router.put('/profile', authenticateToken, async (req, res, next) => {
    const allowedText = [
        'full_name', 'student_index', 'faculty', 'department', 'year_of_study',
        'headline', 'bio', 'availability', 'phone', 'contact_preference',
    ];
    const sets = [];
    const vals = [];

    for (const field of allowedText) {
        if (req.body[field] !== undefined) {
            sets.push(`\`${field}\` = ?`);
            vals.push(typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field]);
        }
    }
    if (req.body.skills !== undefined) {
        sets.push('`skills` = ?');
        vals.push(serializeStringList(req.body.skills));
    }
    if (req.body.interests !== undefined) {
        sets.push('`interests` = ?');
        vals.push(serializeStringList(req.body.interests));
    }
    for (const urlField of ['avatar_url', 'linkedin_url', 'github_url']) {
        if (req.body[urlField] !== undefined) {
            sets.push(`\`${urlField}\` = ?`);
            vals.push(sanitizeUrl(req.body[urlField]));
        }
    }

    if (sets.length === 0) {
        return res.status(400).json({ message: 'No valid fields provided for update.' });
    }

    try {
        vals.push(req.user.id);
        await db.query(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`, vals);
        const [updated] = await db.query(`SELECT ${USER_SAFE_COLS} FROM users WHERE id = ?`, [req.user.id]);
        res.json({ message: 'Profile updated successfully!', user: formatUserRow(updated[0]) });
    } catch (err) {
        next(err);
    }
});

// PUT /api/users/password — Change password safely
router.put(
    '/password',
    authenticateToken,
    [
        body('currentPassword').notEmpty().withMessage('Current password is required.'),
        body('newPassword')
            .isLength({ min: 8 })
            .withMessage('New password must be at least 8 characters.')
            .matches(/\d/)
            .withMessage('New password must include a number.'),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        try {
            const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
            const ok = await bcrypt.compare(req.body.currentPassword, rows[0].password_hash);
            if (!ok) return res.status(400).json({ message: 'Current password is incorrect.' });

            const newHash = await bcrypt.hash(req.body.newPassword, 10);
            await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
            res.json({ message: 'Password updated successfully.' });
        } catch (err) {
            next(err);
        }
    }
);

// POST /api/users/follow/:id
router.post('/follow/:id', authenticateToken, async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId) return res.status(400).json({ message: 'Invalid user ID.' });
    if (targetId === req.user.id) return res.status(400).json({ message: 'You cannot follow yourself.' });

    try {
        const [target] = await db.query('SELECT id FROM users WHERE id = ? AND is_active = 1', [targetId]);
        if (target.length === 0) return res.status(404).json({ message: 'User not found.' });

        await db.query('INSERT IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)', [req.user.id, targetId]);
        await db.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'new_follower', ?, 'user', ?)`,
            [targetId, req.user.id, req.user.id, `${req.user.full_name} started following you.`]
        );
        res.json({ message: 'Now following user.' });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/users/follow/:id
router.delete('/follow/:id', authenticateToken, async (req, res, next) => {
    const targetId = parsePositiveInt(req.params.id);
    if (!targetId) return res.status(400).json({ message: 'Invalid user ID.' });

    try {
        await db.query('DELETE FROM follows WHERE follower_id = ? AND following_id = ?', [req.user.id, targetId]);
        res.json({ message: 'Unfollowed user.' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
