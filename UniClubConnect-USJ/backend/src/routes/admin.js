// ============================================================================
//  ADMIN ROUTES (Strict RBAC: admin role ONLY)
//  File: backend/src/routes/admin.js
// ============================================================================

const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// Protect every route in this router with authentication + admin role check
router.use(authenticateToken, authorizeRoles('admin'));

// GET /api/admin/dashboard
router.get('/dashboard', async (req, res, next) => {
    try {
        const [[users]] = await db.query('SELECT COUNT(*) AS count FROM users');
        const [[students]] = await db.query("SELECT COUNT(*) AS count FROM users WHERE role = 'student'");
        const [[leaders]] = await db.query("SELECT COUNT(*) AS count FROM users WHERE role = 'club_leader'");
        const [[clubs]] = await db.query('SELECT COUNT(*) AS count FROM clubs WHERE is_active = 1');
        const [[pendingClubs]] = await db.query('SELECT COUNT(*) AS count FROM clubs WHERE is_approved = 0 AND is_active = 1');
        const [[posts]] = await db.query('SELECT COUNT(*) AS count FROM posts WHERE is_active = 1');
        const [[events]] = await db.query('SELECT COUNT(*) AS count FROM events');
        const [[messages]] = await db.query('SELECT COUNT(*) AS count FROM contact_messages');

        const [recentInquiries] = await db.query(
            `SELECT cm.*, c.name AS club_name FROM contact_messages cm
             LEFT JOIN clubs c ON cm.club_id = c.id
             ORDER BY cm.created_at DESC LIMIT 10`
        );

        res.json({
            stats: {
                total_users: users.count,
                students: students.count,
                club_leaders: leaders.count,
                total_clubs: clubs.count,
                pending_clubs: pendingClubs.count,
                total_posts: posts.count,
                total_events: events.count,
                inquiries: messages.count,
            },
            recentInquiries,
        });
    } catch (err) {
        next(err);
    }
});

// GET /api/admin/clubs — All clubs including pending approval
router.get('/clubs', async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT c.*, cat.name AS category_name, u.full_name AS leader_name, u.email AS leader_email
             FROM clubs c
             JOIN categories cat ON c.category_id = cat.id
             JOIN users u ON c.leader_id = u.id
             WHERE c.is_active = 1
             ORDER BY c.is_approved ASC, c.created_at DESC`
        );
        res.json({ clubs: rows });
    } catch (err) {
        next(err);
    }
});

// PUT /api/admin/clubs/:id/approve
router.put('/clubs/:id/approve', async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid club ID.' });
    try {
        await db.query('UPDATE clubs SET is_approved = 1 WHERE id = ?', [id]);
        const [clubs] = await db.query('SELECT leader_id, name FROM clubs WHERE id = ?', [id]);
        if (clubs.length > 0) {
            await db.query(
                `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                 VALUES (?, ?, 'club_approved', ?, 'club', ?)`,
                [clubs[0].leader_id, req.user.id, id, `Your club "${clubs[0].name}" has been approved!`]
            );
        }
        res.json({ message: 'Club approved!' });
    } catch (err) {
        next(err);
    }
});

// PUT /api/admin/clubs/:id/feature
router.put('/clubs/:id/feature', async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid club ID.' });
    try {
        await db.query('UPDATE clubs SET is_featured = IF(is_featured = 1, 0, 1) WHERE id = ?', [id]);
        res.json({ message: 'Club featured status toggled.' });
    } catch (err) {
        next(err);
    }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT id, full_name, email, role, faculty, year_of_study, is_active, is_verified, created_at
             FROM users ORDER BY created_at DESC LIMIT 100`
        );
        res.json({ users: rows });
    } catch (err) {
        next(err);
    }
});

// PUT /api/admin/users/:id/toggle-active
router.put('/users/:id/toggle-active', async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid user ID.' });
    if (id === req.user.id) return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
    try {
        await db.query('UPDATE users SET is_active = IF(is_active = 1, 0, 1) WHERE id = ?', [id]);
        res.json({ message: 'User status updated.' });
    } catch (err) {
        next(err);
    }
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    const { role } = req.body;
    if (!id || !['student', 'club_leader', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Invalid user ID or role.' });
    }
    try {
        await db.query('UPDATE users SET role = ? WHERE id = ?', [role, id]);
        res.json({ message: 'User role updated.' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
