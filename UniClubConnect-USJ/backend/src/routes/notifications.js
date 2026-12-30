// ============================================================
// NOTIFICATION ROUTES
// Handles: Get notifications, mark as read
// ============================================================

const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// ============================================================
// GET /api/notifications
// Get all notifications for the current user.
// ============================================================
router.get('/', authenticateToken, async (req, res, next) => {
    const { unread_only, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    try {
        let query = `
            SELECT n.*, u.full_name AS actor_name, u.avatar_url AS actor_avatar
            FROM notifications n
            LEFT JOIN users u ON n.actor_id = u.id
            WHERE n.recipient_id = ?
        `;
        const params = [req.user.id];

        if (unread_only === 'true') {
            query += ' AND n.is_read = FALSE';
        }

        // Count unread for the badge.
        const [unreadCount] = await db.query(
            'SELECT COUNT(*) AS count FROM notifications WHERE recipient_id = ? AND is_read = FALSE',
            [req.user.id]
        );

        query += ' ORDER BY n.created_at DESC LIMIT ? OFFSET ?';
        params.push(parseInt(limit), offset);

        const [notifications] = await db.query(query, params);

        res.json({
            notifications,
            unread_count: unreadCount[0].count
        });

    } catch (error) {
        next(error);
    }
});

// ============================================================
// PUT /api/notifications/:id/read
// Mark a notification as read.
// ============================================================
router.put('/:id/read', authenticateToken, async (req, res, next) => {
    try {
        const [result] = await db.query(
            'UPDATE notifications SET is_read = TRUE WHERE id = ? AND recipient_id = ?',
            [req.params.id, req.user.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ message: 'Notification not found.' });
        }

        res.json({ message: 'Notification marked as read.' });

    } catch (error) {
        next(error);
    }
});

// ============================================================
// PUT /api/notifications/read-all
// Mark all notifications as read for the current user.
// ============================================================
router.put('/read-all', authenticateToken, async (req, res, next) => {
    try {
        await db.query(
            'UPDATE notifications SET is_read = TRUE WHERE recipient_id = ? AND is_read = FALSE',
            [req.user.id]
        );

        res.json({ message: 'All notifications marked as read.' });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
