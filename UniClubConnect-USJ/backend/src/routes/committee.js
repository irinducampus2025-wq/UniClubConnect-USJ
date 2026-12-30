// ============================================================================
//  COMMITTEE MEMBERS & LEADERS ROUTES
//  File: backend/src/routes/committee.js
// ============================================================================
//  Fulfils the core requirement:
//    "Display and manage details of the main committee members and club leaders
//     (including options to add / update / remove / show these details)."
//
//  SECURITY:
//    - GET is public so any student can inspect club leadership before joining.
//    - POST / PUT / DELETE verify the requester is the club's leader/admin
//      via `canManageClub()`, preventing IDOR (Insecure Direct Object Reference).
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { canManageClub, parsePositiveInt, sanitizeUrl } = require('../utils/helpers');

const router = express.Router();

// GET /api/committee/club/:clubId — List all committee members ordered by display_order
router.get('/club/:clubId', async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.clubId);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    try {
        const [rows] = await db.query(
            `SELECT cm.*, u.avatar_url AS linked_avatar, u.headline AS linked_headline
             FROM committee_members cm
             LEFT JOIN users u ON cm.user_id = u.id
             WHERE cm.club_id = ?
             ORDER BY cm.display_order ASC, cm.id ASC`,
            [clubId]
        );
        res.json({ committee: rows });
    } catch (err) {
        next(err);
    }
});

// POST /api/committee/club/:clubId — Add a committee member / leader
router.post(
    '/club/:clubId',
    authenticateToken,
    [
        body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required (2–100 chars).'),
        body('role_title').trim().isLength({ min: 2, max: 100 }).withMessage('Role title is required (e.g., President).'),
        body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail().withMessage('Invalid email address.'),
        body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
        body('department').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
        body('year_of_study').optional({ checkFalsy: true }).trim().isLength({ max: 40 }),
        body('bio').optional({ checkFalsy: true }).trim().isLength({ max: 400 }),
        body('term_year').optional({ checkFalsy: true }).trim().isLength({ max: 20 }),
        body('display_order').optional().isInt({ min: 1, max: 999 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
        }

        const clubId = parsePositiveInt(req.params.clubId);
        if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

        try {
            const auth = await canManageClub(db, clubId, req.user);
            if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

            const {
                user_id = null,
                full_name,
                role_title,
                email = null,
                phone = null,
                department = null,
                year_of_study = null,
                bio = null,
                avatar_url = null,
                term_year = '2026/2027',
                display_order = 10,
            } = req.body;

            const safeUserId = user_id ? parsePositiveInt(user_id) : null;
            const safeAvatar = sanitizeUrl(avatar_url);

            const [result] = await db.query(
                `INSERT INTO committee_members
                 (club_id, user_id, full_name, role_title, email, phone, department, year_of_study, bio, avatar_url, term_year, display_order)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [clubId, safeUserId, full_name, role_title, email, phone, department, year_of_study, bio, safeAvatar, term_year, display_order]
            );

            const [created] = await db.query('SELECT * FROM committee_members WHERE id = ?', [result.insertId]);
            res.status(201).json({ message: 'Committee member added successfully.', member: created[0] });
        } catch (err) {
            next(err);
        }
    }
);

// PUT /api/committee/:id — Update an existing committee member
router.put(
    '/:id',
    authenticateToken,
    [
        body('full_name').optional().trim().isLength({ min: 2, max: 100 }),
        body('role_title').optional().trim().isLength({ min: 2, max: 100 }),
        body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
        body('display_order').optional().isInt({ min: 1, max: 999 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
        }

        const id = parsePositiveInt(req.params.id);
        if (!id) return res.status(400).json({ message: 'Invalid committee member ID.' });

        try {
            const [existing] = await db.query('SELECT * FROM committee_members WHERE id = ?', [id]);
            if (existing.length === 0) return res.status(404).json({ message: 'Committee member not found.' });

            const auth = await canManageClub(db, existing[0].club_id, req.user);
            if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

            // Explicit field whitelist prevents mass-assignment attacks
            const fields = ['full_name', 'role_title', 'email', 'phone', 'department', 'year_of_study', 'bio', 'term_year', 'display_order'];
            const sets = [];
            const vals = [];
            for (const f of fields) {
                if (req.body[f] !== undefined) {
                    sets.push(`\`${f}\` = ?`);
                    vals.push(req.body[f]);
                }
            }
            if (req.body.avatar_url !== undefined) {
                sets.push('`avatar_url` = ?');
                vals.push(sanitizeUrl(req.body.avatar_url));
            }
            if (sets.length === 0) return res.status(400).json({ message: 'No valid fields provided.' });

            vals.push(id);
            await db.query(`UPDATE committee_members SET ${sets.join(', ')} WHERE id = ?`, vals);
            const [updated] = await db.query('SELECT * FROM committee_members WHERE id = ?', [id]);
            res.json({ message: 'Committee member updated.', member: updated[0] });
        } catch (err) {
            next(err);
        }
    }
);

// DELETE /api/committee/:id — Remove a committee member
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid committee member ID.' });

    try {
        const [existing] = await db.query('SELECT club_id FROM committee_members WHERE id = ?', [id]);
        if (existing.length === 0) return res.status(404).json({ message: 'Committee member not found.' });

        const auth = await canManageClub(db, existing[0].club_id, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        await db.query('DELETE FROM committee_members WHERE id = ?', [id]);
        res.json({ message: 'Committee member removed.' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
