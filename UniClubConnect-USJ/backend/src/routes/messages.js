// ============================================================================
//  DIRECT MESSAGING / MENTORSHIP CHAT ROUTES
//  File: backend/src/routes/messages.js
// ============================================================================
//  Connects:
//    - Junior students ↔ Experienced senior students (peer mentorship!)
//    - Students ↔ Club leaders (direct contact & inquiries about clubs!)
//
//  ALTERNATIVE APPROACH: WebSockets (Socket.io)
//    - Pros: Sub-second instant push messages.
//    - Cons: Harder deployment on shared/serverless hosts and extra state.
//    - Our choice: REST + lightweight 5-second smart polling on the active chat.
//      Works reliably on EVERY Node/MySQL/phpMyAdmin setup with zero firewall issues!
//
//  SECURITY:
//    - Every route requires authentication.
//    - Users can ONLY read conversations where they are sender OR receiver
//      (prevents eavesdropping / IDOR).
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// GET /api/messages/conversations — List unique chat partners + latest message + unread count
router.get('/conversations', authenticateToken, async (req, res, next) => {
    const me = req.user.id;
    try {
        const [rows] = await db.query(
            `SELECT
                m.id, m.sender_id, m.receiver_id, m.club_id, m.body, m.is_read, m.created_at,
                u.id AS partner_id, u.full_name AS partner_name, u.avatar_url AS partner_avatar,
                u.role AS partner_role, u.headline AS partner_headline, u.faculty AS partner_faculty,
                c.name AS club_name
             FROM messages m
             JOIN users u ON u.id = IF(m.sender_id = ?, m.receiver_id, m.sender_id)
             LEFT JOIN clubs c ON c.id = m.club_id
             WHERE m.sender_id = ? OR m.receiver_id = ?
             ORDER BY m.created_at DESC`,
            [me, me, me]
        );

        // Group into one thread summary per partner
        const map = new Map();
        for (const r of rows) {
            if (!map.has(r.partner_id)) {
                map.set(r.partner_id, {
                    partner_id: r.partner_id,
                    partner_name: r.partner_name,
                    partner_avatar: r.partner_avatar,
                    partner_role: r.partner_role,
                    partner_headline: r.partner_headline,
                    partner_faculty: r.partner_faculty,
                    club_id: r.club_id,
                    club_name: r.club_name,
                    last_message: r.body,
                    last_at: r.created_at,
                    last_sender_id: r.sender_id,
                    unread_count: 0,
                });
            }
            if (r.receiver_id === me && !r.is_read) {
                map.get(r.partner_id).unread_count += 1;
            }
        }

        res.json({ conversations: Array.from(map.values()) });
    } catch (err) {
        next(err);
    }
});

// GET /api/messages/unread-count — Used by Navbar badge
router.get('/unread-count', authenticateToken, async (req, res, next) => {
    try {
        const [rows] = await db.query(
            'SELECT COUNT(*) AS unread FROM messages WHERE receiver_id = ? AND is_read = 0',
            [req.user.id]
        );
        res.json({ unread: rows[0].unread || 0 });
    } catch (err) {
        next(err);
    }
});

// GET /api/messages/thread/:partnerId — Fetch full chat history with one user & mark read
router.get('/thread/:partnerId', authenticateToken, async (req, res, next) => {
    const me = req.user.id;
    const partnerId = parsePositiveInt(req.params.partnerId);
    if (!partnerId) return res.status(400).json({ message: 'Invalid user ID.' });

    try {
        const [partners] = await db.query(
            `SELECT id, full_name, avatar_url, role, headline, faculty, department, year_of_study, availability
             FROM users WHERE id = ? AND is_active = 1`,
            [partnerId]
        );
        if (partners.length === 0) return res.status(404).json({ message: 'User not found.' });

        const [messages] = await db.query(
            `SELECT m.*, c.name AS club_name
             FROM messages m
             LEFT JOIN clubs c ON c.id = m.club_id
             WHERE (m.sender_id = ? AND m.receiver_id = ?)
                OR (m.sender_id = ? AND m.receiver_id = ?)
             ORDER BY m.created_at ASC
             LIMIT 250`,
            [me, partnerId, partnerId, me]
        );

        // Mark incoming messages as read
        await db.query(
            'UPDATE messages SET is_read = 1 WHERE sender_id = ? AND receiver_id = ? AND is_read = 0',
            [partnerId, me]
        );

        res.json({ partner: partners[0], messages });
    } catch (err) {
        next(err);
    }
});

// POST /api/messages — Send a direct message to a student or club leader
router.post(
    '/',
    authenticateToken,
    [
        body('receiver_id').isInt({ min: 1 }).withMessage('Valid recipient is required.'),
        body('body').trim().isLength({ min: 1, max: 2000 }).withMessage('Message must be between 1 and 2000 characters.'),
        body('club_id').optional({ nullable: true }).isInt({ min: 1 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        const senderId = req.user.id;
        const receiverId = Number(req.body.receiver_id);
        const clubId = req.body.club_id ? Number(req.body.club_id) : null;
        const bodyText = req.body.body.trim();

        if (senderId === receiverId) {
            return res.status(400).json({ message: 'You cannot send a message to yourself.' });
        }

        try {
            const [receivers] = await db.query('SELECT id, full_name FROM users WHERE id = ? AND is_active = 1', [receiverId]);
            if (receivers.length === 0) return res.status(404).json({ message: 'Recipient not found.' });

            const [result] = await db.query(
                'INSERT INTO messages (sender_id, receiver_id, club_id, body) VALUES (?, ?, ?, ?)',
                [senderId, receiverId, clubId, bodyText]
            );

            // Create in-app notification for recipient
            await db.query(
                `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                 VALUES (?, ?, 'new_message', ?, 'message', ?)`,
                [receiverId, senderId, senderId, `${req.user.full_name} sent you a message.`]
            );

            const [created] = await db.query(
                `SELECT m.*, c.name AS club_name FROM messages m
                 LEFT JOIN clubs c ON c.id = m.club_id
                 WHERE m.id = ?`,
                [result.insertId]
            );

            res.status(201).json({ message: 'Message sent.', data: created[0] });
        } catch (err) {
            next(err);
        }
    }
);

module.exports = router;
