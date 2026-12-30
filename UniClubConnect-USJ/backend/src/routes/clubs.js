// ============================================================================
//  CLUBS & SOCIETIES ROUTES
//  File: backend/src/routes/clubs.js
// ============================================================================
//  Full CRUD + Student Matching + Reviews/Ideas + Bookmarks + Recruitment Invites!
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const {
    canManageClub,
    formatClubRow,
    parsePositiveInt,
    parsePagination,
    parseStringList,
    serializeStringList,
    sanitizeUrl,
} = require('../utils/helpers');

const router = express.Router();

// GET /api/clubs/stats/overview — Live platform counts for the Home Hero & Stats strip
router.get('/stats/overview', async (req, res, next) => {
    try {
        const [[clubs]] = await db.query('SELECT COUNT(*) AS count FROM clubs WHERE is_approved = 1 AND is_active = 1');
        const [[projects]] = await db.query('SELECT COUNT(*) AS count FROM projects');
        const [[students]] = await db.query("SELECT COUNT(*) AS count FROM users WHERE is_active = 1 AND role IN ('student','club_leader')");
        const [[events]] = await db.query('SELECT COUNT(*) AS count FROM events');
        const [[posts]] = await db.query('SELECT COUNT(*) AS count FROM posts WHERE is_active = 1');
        const [[memberships]] = await db.query("SELECT COUNT(*) AS count FROM memberships WHERE status = 'active'");
        res.json({
            stats: {
                clubs: clubs.count,
                projects: projects.count,
                students: students.count,
                events: events.count,
                posts: posts.count,
                memberships: memberships.count,
            },
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs/my-managed — Clubs led by the currently logged-in user (Club Leader Dashboard!)
router.get('/my-managed', authenticateToken, async (req, res, next) => {
    try {
        const isAdmin = req.user.role === 'admin';
        const [rows] = await db.query(
            `SELECT c.*, cat.name AS category_name, cat.accent AS category_accent,
                    (SELECT COUNT(*) FROM join_requests jr WHERE jr.club_id = c.id AND jr.status = 'pending') AS pending_requests,
                    (SELECT COUNT(*) FROM invitations i WHERE i.club_id = c.id AND i.status = 'pending') AS pending_invitations,
                    (SELECT COUNT(*) FROM events e WHERE e.club_id = c.id) AS event_count,
                    (SELECT COUNT(*) FROM committee_members cm WHERE cm.club_id = c.id) AS committee_count
             FROM clubs c
             JOIN categories cat ON c.category_id = cat.id
             WHERE c.is_active = 1 ${isAdmin ? '' : 'AND c.leader_id = ?'}
             ORDER BY c.created_at DESC`,
            isAdmin ? [] : [req.user.id]
        );
        res.json({ clubs: rows.map(formatClubRow) });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs/saved/me — Bookmarked clubs for the current student
router.get('/saved/me', authenticateToken, async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT c.*, cat.name AS category_name, cat.accent AS category_accent
             FROM saved_clubs s
             JOIN clubs c ON s.club_id = c.id
             JOIN categories cat ON c.category_id = cat.id
             WHERE s.user_id = ? AND c.is_active = 1
             ORDER BY s.created_at DESC`,
            [req.user.id]
        );
        res.json({ clubs: rows.map(formatClubRow) });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs — Browse, search, filter by category/faculty/channel/type/sort
router.get('/', optionalAuth, async (req, res, next) => {
    const { category, faculty, channel, search, membership_type, featured, sort = 'popular' } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 30, 60);

    try {
        let where = 'WHERE c.is_active = 1 AND c.is_approved = 1';
        const params = [];

        if (category) {
            if (parsePositiveInt(category)) {
                where += ' AND c.category_id = ?';
                params.push(parsePositiveInt(category));
            } else {
                where += ' AND cat.slug = ?';
                params.push(category);
            }
        }
        if (faculty && faculty.trim()) {
            const fVal = faculty.trim();
            if (fVal === 'All Faculties') {
                where += ' AND c.faculty_scope = ?';
                params.push('All Faculties');
            } else {
                where += ' AND c.faculty_scope LIKE ?';
                params.push(`%${fVal}%`);
            }
        }
        if (channel) {
            if (channel === 'join_form') where += " AND c.join_form_url IS NOT NULL AND c.join_form_url != ''";
            else if (channel === 'whatsapp') where += " AND c.social_whatsapp IS NOT NULL AND c.social_whatsapp != ''";
            else if (channel === 'instagram') where += " AND c.social_instagram IS NOT NULL AND c.social_instagram != ''";
            else if (channel === 'linkedin') where += " AND c.social_linkedin IS NOT NULL AND c.social_linkedin != ''";
        }
        if (search) {
            const like = `%${search.trim()}%`;
            where += ' AND (c.name LIKE ? OR c.tagline LIKE ? OR c.description LIKE ? OR c.needed_skills LIKE ? OR c.faculty_scope LIKE ?)';
            params.push(like, like, like, like, like);
        }
        if (membership_type && ['open', 'application_required'].includes(membership_type)) {
            where += ' AND c.membership_type = ?';
            params.push(membership_type);
        }
        if (featured === 'true') {
            where += ' AND c.is_featured = 1';
        }

        const orderSql =
            sort === 'newest' ? 'c.created_at DESC'
                : sort === 'name' ? 'c.name ASC'
                    : 'c.is_featured DESC, c.member_count DESC, c.name ASC';

        const [[countRow]] = await db.query(
            `SELECT COUNT(*) AS total FROM clubs c JOIN categories cat ON c.category_id = cat.id ${where}`,
            params
        );

        const userSubquery = req.user
            ? `, (SELECT m.status FROM memberships m WHERE m.club_id = c.id AND m.user_id = ${Number(req.user.id)} LIMIT 1) AS my_membership_status
               , (SELECT COUNT(*) FROM saved_clubs s WHERE s.club_id = c.id AND s.user_id = ${Number(req.user.id)}) AS is_saved`
            : ', NULL AS my_membership_status, 0 AS is_saved';

        const [rows] = await db.query(
            `SELECT c.*, cat.name AS category_name, cat.slug AS category_slug, cat.accent AS category_accent,
                    u.full_name AS leader_name, u.avatar_url AS leader_avatar,
                    ROUND(COALESCE((SELECT AVG(r.rating) FROM club_reviews r WHERE r.club_id = c.id), 0), 1) AS avg_rating,
                    (SELECT COUNT(*) FROM club_reviews r WHERE r.club_id = c.id) AS review_count
                    ${userSubquery}
             FROM clubs c
             JOIN categories cat ON c.category_id = cat.id
             JOIN users u ON c.leader_id = u.id
             ${where}
             ORDER BY ${orderSql}
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        res.json({
            clubs: rows.map((r) => ({ ...formatClubRow(r), is_saved: Boolean(r.is_saved) })),
            pagination: {
                page,
                limit,
                total: countRow.total,
                totalPages: Math.ceil(countRow.total / limit),
            },
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs/:id — Complete Club Detail (info + committee + members + events + reviews)
router.get('/:id', optionalAuth, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const [rows] = await db.query(
            `SELECT c.*, cat.name AS category_name, cat.slug AS category_slug, cat.accent AS category_accent,
                    u.id AS leader_id, u.full_name AS leader_name, u.email AS leader_email,
                    u.avatar_url AS leader_avatar, u.headline AS leader_headline,
                    ROUND(COALESCE((SELECT AVG(r.rating) FROM club_reviews r WHERE r.club_id = c.id), 0), 1) AS avg_rating
             FROM clubs c
             JOIN categories cat ON c.category_id = cat.id
             JOIN users u ON c.leader_id = u.id
             WHERE c.id = ? AND c.is_active = 1`,
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Club not found.' });

        const club = formatClubRow(rows[0]);

        const [committee] = await db.query(
            `SELECT cm.*, u.avatar_url AS linked_avatar
             FROM committee_members cm
             LEFT JOIN users u ON cm.user_id = u.id
             WHERE cm.club_id = ?
             ORDER BY cm.display_order ASC, cm.id ASC`,
            [id]
        );

        const [members] = await db.query(
            `SELECT m.id, m.user_id, m.club_role, m.position_title, m.joined_at,
                    u.full_name, u.avatar_url, u.headline, u.faculty, u.year_of_study, u.skills
             FROM memberships m
             JOIN users u ON m.user_id = u.id
             WHERE m.club_id = ? AND m.status = 'active'
             ORDER BY FIELD(m.club_role, 'leader', 'committee', 'moderator', 'member'), m.joined_at ASC`,
            [id]
        );

        const [events] = await db.query(
            `SELECT * FROM events WHERE club_id = ? ORDER BY event_date ASC LIMIT 10`,
            [id]
        );

        const [reviews] = await db.query(
            `SELECT r.*, u.full_name, u.avatar_url, u.faculty
             FROM club_reviews r
             JOIN users u ON r.user_id = u.id
             WHERE r.club_id = ?
             ORDER BY r.created_at DESC LIMIT 30`,
            [id]
        );

        let userState = { isMember: false, hasPendingRequest: false, isSaved: false, canManage: false };
        if (req.user) {
            const [m] = await db.query("SELECT id FROM memberships WHERE club_id = ? AND user_id = ? AND status = 'active'", [id, req.user.id]);
            const [jr] = await db.query("SELECT id FROM join_requests WHERE club_id = ? AND user_id = ? AND status = 'pending'", [id, req.user.id]);
            const [sv] = await db.query('SELECT id FROM saved_clubs WHERE club_id = ? AND user_id = ?', [id, req.user.id]);
            userState = {
                isMember: m.length > 0,
                hasPendingRequest: jr.length > 0,
                isSaved: sv.length > 0,
                canManage: req.user.role === 'admin' || club.leader_id === req.user.id,
            };
        }

        res.json({
            club,
            committee,
            members: members.map((m) => ({ ...m, skills: parseStringList(m.skills) })),
            events,
            reviews,
            userState,
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/clubs — Create a new club (auto-approved if created by admin)
router.post(
    '/',
    authenticateToken,
    [
        body('name').trim().isLength({ min: 3, max: 140 }).withMessage('Club name must be 3–140 characters.'),
        body('description').trim().isLength({ min: 20, max: 4000 }).withMessage('Description must be at least 20 characters.'),
        body('category_id').isInt({ min: 1 }).withMessage('Category is required.'),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const {
            name,
            tagline = null,
            description,
            mission = null,
            category_id,
            faculty_scope = 'All Faculties',
            location = null,
            meeting_schedule = null,
            contact_email = req.user.email,
            contact_phone = null,
            social_instagram = null,
            social_linkedin = null,
            social_whatsapp = null,
            social_website = null,
            join_form_url = null,
            needed_skills = [],
            membership_type = 'application_required',
            cover_image_url = null,
            logo_url = null,
        } = req.body;

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            const isApproved = req.user.role === 'admin' ? 1 : 1; // Immediately visible for university demo (admin can toggle)
            const [result] = await conn.query(
                `INSERT INTO clubs
                 (name, tagline, description, mission, category_id, leader_id, faculty_scope, location, meeting_schedule,
                  contact_email, contact_phone, social_instagram, social_linkedin, social_whatsapp, social_website, join_form_url,
                  needed_skills, membership_type, cover_image_url, logo_url, member_count, is_approved)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
                [
                    name, tagline, description, mission, category_id, req.user.id, faculty_scope,
                    location, meeting_schedule, contact_email, contact_phone,
                    sanitizeUrl(social_instagram), sanitizeUrl(social_linkedin), sanitizeUrl(social_whatsapp),
                    sanitizeUrl(social_website), sanitizeUrl(join_form_url),
                    serializeStringList(needed_skills),
                    membership_type === 'open' ? 'open' : 'application_required',
                    sanitizeUrl(cover_image_url), sanitizeUrl(logo_url), isApproved,
                ]
            );

            const clubId = result.insertId;
            await conn.query(
                `INSERT INTO memberships (user_id, club_id, club_role, position_title, status)
                 VALUES (?, ?, 'leader', 'President', 'active')`,
                [req.user.id, clubId]
            );
            await conn.query(
                `INSERT INTO committee_members (club_id, user_id, full_name, role_title, email, department, year_of_study, display_order)
                 VALUES (?, ?, ?, 'President', ?, ?, ?, 1)`,
                [clubId, req.user.id, req.user.full_name, req.user.email, req.user.department, req.user.year_of_study]
            );

            await conn.commit();
            const [created] = await db.query('SELECT * FROM clubs WHERE id = ?', [clubId]);
            res.status(201).json({ message: 'Club created successfully!', club: formatClubRow(created[0]) });
        } catch (err) {
            await conn.rollback();
            if (err.code === 'ER_DUP_ENTRY') {
                return res.status(409).json({ message: 'A club with this name already exists.' });
            }
            next(err);
        } finally {
            conn.release();
        }
    }
);

// PUT /api/clubs/:id — Update club info
router.put('/:id', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const auth = await canManageClub(db, clubId, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        const allowed = ['name', 'tagline', 'description', 'mission', 'category_id', 'faculty_scope', 'location', 'meeting_schedule', 'contact_email', 'contact_phone', 'membership_type'];
        const sets = [];
        const vals = [];
        for (const f of allowed) {
            if (req.body[f] !== undefined) {
                sets.push(`\`${f}\` = ?`);
                vals.push(req.body[f]);
            }
        }
        if (req.body.needed_skills !== undefined) {
            sets.push('`needed_skills` = ?');
            vals.push(serializeStringList(req.body.needed_skills));
        }
        for (const u of ['logo_url', 'cover_image_url', 'social_instagram', 'social_linkedin', 'social_whatsapp', 'social_website', 'join_form_url']) {
            if (req.body[u] !== undefined) {
                sets.push(`\`${u}\` = ?`);
                vals.push(sanitizeUrl(req.body[u]));
            }
        }
        if (sets.length === 0) return res.status(400).json({ message: 'No valid fields to update.' });

        vals.push(clubId);
        await db.query(`UPDATE clubs SET ${sets.join(', ')} WHERE id = ?`, vals);
        const [updated] = await db.query('SELECT * FROM clubs WHERE id = ?', [clubId]);
        res.json({ message: 'Club updated successfully.', club: formatClubRow(updated[0]) });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/clubs/:id — Soft-delete club
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const auth = await canManageClub(db, clubId, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });
        await db.query('UPDATE clubs SET is_active = 0 WHERE id = ?', [clubId]);
        res.json({ message: 'Club archived successfully.' });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs/:id/members
router.get('/:id/members', optionalAuth, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const [members] = await db.query(
            `SELECT m.*, u.full_name, u.avatar_url, u.headline, u.faculty, u.department, u.year_of_study, u.skills
             FROM memberships m
             JOIN users u ON m.user_id = u.id
             WHERE m.club_id = ? AND m.status = 'active'
             ORDER BY FIELD(m.club_role, 'leader', 'committee', 'moderator', 'member'), m.joined_at ASC`,
            [clubId]
        );
        res.json({ members: members.map((m) => ({ ...m, skills: parseStringList(m.skills) })) });
    } catch (err) {
        next(err);
    }
});

// GET /api/clubs/:id/join-requests — Pending join requests (leader/admin only)
router.get('/:id/join-requests', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const auth = await canManageClub(db, clubId, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        const [rows] = await db.query(
            `SELECT jr.*, u.full_name, u.email, u.avatar_url, u.headline, u.faculty, u.department, u.year_of_study, u.skills
             FROM join_requests jr
             JOIN users u ON jr.user_id = u.id
             WHERE jr.club_id = ? AND jr.status = 'pending'
             ORDER BY jr.created_at DESC`,
            [clubId]
        );
        res.json({ requests: rows.map((r) => ({ ...r, skills: parseStringList(r.skills) })) });
    } catch (err) {
        next(err);
    }
});

// POST /api/clubs/:id/join-request — Student applies to join (or auto-joins if membership_type='open')
router.post('/:id/join-request', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    const { message = '', preferred_team = 'General Member' } = req.body;
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [clubs] = await conn.query('SELECT id, name, leader_id, membership_type FROM clubs WHERE id = ? AND is_active = 1', [clubId]);
        if (clubs.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: 'Club not found.' });
        }
        const club = clubs[0];

        const [already] = await conn.query("SELECT id FROM memberships WHERE club_id = ? AND user_id = ? AND status = 'active'", [clubId, req.user.id]);
        if (already.length > 0) {
            await conn.rollback();
            return res.status(400).json({ message: 'You are already a member of this club.' });
        }

        if (club.membership_type === 'open') {
            await conn.query(
                `INSERT INTO memberships (user_id, club_id, club_role, position_title, status)
                 VALUES (?, ?, 'member', ?, 'active')
                 ON DUPLICATE KEY UPDATE status = 'active', left_at = NULL`,
                [req.user.id, clubId, preferred_team]
            );
            await conn.query('UPDATE clubs SET member_count = member_count + 1 WHERE id = ?', [clubId]);
            await conn.query(
                `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                 VALUES (?, ?, 'new_member', ?, 'club', ?)`,
                [club.leader_id, req.user.id, clubId, `${req.user.full_name} joined "${club.name}"!`]
            );
            await conn.commit();
            return res.status(201).json({ joined: true, message: `Welcome! You are now a member of ${club.name}.` });
        }

        const [pending] = await conn.query("SELECT id FROM join_requests WHERE club_id = ? AND user_id = ? AND status = 'pending'", [clubId, req.user.id]);
        if (pending.length > 0) {
            await conn.rollback();
            return res.status(400).json({ message: 'You already have a pending request for this club.' });
        }

        const [result] = await conn.query(
            'INSERT INTO join_requests (user_id, club_id, message, preferred_team) VALUES (?, ?, ?, ?)',
            [req.user.id, clubId, String(message).slice(0, 1000), String(preferred_team).slice(0, 100)]
        );
        await conn.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'join_request', ?, 'join_request', ?)`,
            [club.leader_id, req.user.id, result.insertId, `${req.user.full_name} requested to join "${club.name}".`]
        );

        await conn.commit();
        res.status(201).json({ joined: false, message: 'Join request submitted! The club leader will review it soon.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// POST /api/clubs/:id/invite — Club leader invites a student to join (targeted recruitment!)
router.post('/:id/invite', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    const studentId = parsePositiveInt(req.body.student_id);
    if (!clubId || !studentId) return res.status(400).json({ message: 'Valid club ID and student ID are required.' });

    try {
        const auth = await canManageClub(db, clubId, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        const [member] = await db.query("SELECT id FROM memberships WHERE club_id = ? AND user_id = ? AND status = 'active'", [clubId, studentId]);
        if (member.length > 0) return res.status(400).json({ message: 'This student is already a member of your club.' });

        const [pending] = await db.query("SELECT id FROM invitations WHERE club_id = ? AND invited_user_id = ? AND status = 'pending'", [clubId, studentId]);
        if (pending.length > 0) return res.status(400).json({ message: 'A pending invitation was already sent to this student.' });

        const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
        const [result] = await db.query(
            `INSERT INTO invitations (club_id, invited_user_id, invited_by, suggested_role, message, expires_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [clubId, studentId, req.user.id, req.body.suggested_role || 'Member', req.body.message || null, expiresAt]
        );

        await db.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'invitation', ?, 'invitation', ?)`,
            [studentId, req.user.id, result.insertId, `You were invited to join "${auth.club.name}"!`]
        );

        res.status(201).json({ message: 'Invitation sent to student successfully!' });
    } catch (err) {
        next(err);
    }
});

// POST /api/clubs/:id/reviews — Student shares an idea, review, or rating for a club
router.post(
    '/:id/reviews',
    authenticateToken,
    [
        body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
        body('comment').trim().isLength({ min: 5, max: 1000 }).withMessage('Please share at least 5 characters.'),
        body('idea_title').optional({ checkFalsy: true }).trim().isLength({ max: 140 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const clubId = parsePositiveInt(req.params.id);
        if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

        try {
            const [result] = await db.query(
                'INSERT INTO club_reviews (club_id, user_id, rating, idea_title, comment) VALUES (?, ?, ?, ?, ?)',
                [clubId, req.user.id, req.body.rating, req.body.idea_title || null, req.body.comment]
            );
            const [rows] = await db.query(
                `SELECT r.*, u.full_name, u.avatar_url, u.faculty
                 FROM club_reviews r JOIN users u ON r.user_id = u.id WHERE r.id = ?`,
                [result.insertId]
            );
            res.status(201).json({ message: 'Thank you for sharing your idea & feedback!', review: rows[0] });
        } catch (err) {
            next(err);
        }
    }
);

// POST /api/clubs/:id/save — Toggle bookmark/save club
router.post('/:id/save', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.id);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const [existing] = await db.query('SELECT id FROM saved_clubs WHERE user_id = ? AND club_id = ?', [req.user.id, clubId]);
        if (existing.length > 0) {
            await db.query('DELETE FROM saved_clubs WHERE id = ?', [existing[0].id]);
            return res.json({ saved: false, message: 'Removed from saved clubs.' });
        }
        await db.query('INSERT INTO saved_clubs (user_id, club_id) VALUES (?, ?)', [req.user.id, clubId]);
        res.json({ saved: true, message: 'Club saved to your bookmarks!' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
