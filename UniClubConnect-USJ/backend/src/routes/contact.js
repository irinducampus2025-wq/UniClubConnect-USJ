// ============================================================================
//  CONTACT & INQUIRY ROUTES
//  File: backend/src/routes/contact.js
// ============================================================================
//  Allows public visitors or students to submit inquiries from About / FAQ /
//  Club Detail pages directly into MySQL.
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { optionalAuth } = require('../middleware/auth');
const { parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// POST /api/contact
router.post(
    '/',
    optionalAuth,
    [
        body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Name is required.'),
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required.'),
        body('subject').trim().isLength({ min: 3, max: 200 }).withMessage('Subject is required.'),
        body('message').trim().isLength({ min: 10, max: 2500 }).withMessage('Message must be at least 10 characters.'),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const clubId = req.body.club_id ? parsePositiveInt(req.body.club_id) : null;
        try {
            await db.query(
                `INSERT INTO contact_messages (user_id, club_id, name, email, subject, message)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [req.user ? req.user.id : null, clubId, req.body.name, req.body.email, req.body.subject, req.body.message]
            );

            if (clubId) {
                const [clubs] = await db.query('SELECT leader_id, name FROM clubs WHERE id = ?', [clubId]);
                if (clubs.length > 0) {
                    await db.query(
                        `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                         VALUES (?, ?, 'contact_inquiry', ?, 'club', ?)`,
                        [clubs[0].leader_id, req.user ? req.user.id : null, clubId, `New inquiry for ${clubs[0].name}: "${req.body.subject}"`]
                    );
                }
            }

            res.status(201).json({ message: 'Message received! We will respond soon.' });
        } catch (err) {
            next(err);
        }
    }
);

module.exports = router;
