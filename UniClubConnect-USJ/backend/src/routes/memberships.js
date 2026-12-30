// ============================================================================
//  MEMBERSHIP & INVITATION TRANSACTION ROUTES
//  File: backend/src/routes/memberships.js
// ============================================================================
//  Replaces fragile MySQL stored procedures (`CALL sp_approve_join_request`)
//  with rock-solid Node.js ACID transactions (`beginTransaction` / `commit` /
//  `rollback`), guaranteeing 100% compatibility across XAMPP/phpMyAdmin,
//  MariaDB, MySQL 5.7, and MySQL 8.0!
// ============================================================================

const express = require('express');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { canManageClub, parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// GET /api/memberships/my-clubs — Student's joined clubs & pending join requests
router.get('/my-clubs', authenticateToken, async (req, res, next) => {
    try {
        const [joined] = await db.query(
            `SELECT m.*, c.name AS club_name, c.tagline, c.logo_url, c.member_count,
                    c.location, c.meeting_schedule, cat.name AS category_name, cat.accent AS category_accent
             FROM memberships m
             JOIN clubs c ON m.club_id = c.id
             JOIN categories cat ON c.category_id = cat.id
             WHERE m.user_id = ? AND m.status = 'active' AND c.is_active = 1
             ORDER BY m.joined_at DESC`,
            [req.user.id]
        );

        const [pendingRequests] = await db.query(
            `SELECT jr.*, c.name AS club_name, c.tagline, c.member_count, cat.name AS category_name
             FROM join_requests jr
             JOIN clubs c ON jr.club_id = c.id
             JOIN categories cat ON c.category_id = cat.id
             WHERE jr.user_id = ?
             ORDER BY jr.created_at DESC LIMIT 20`,
            [req.user.id]
        );

        res.json({ memberships: joined, requests: pendingRequests });
    } catch (err) {
        next(err);
    }
});

// GET /api/memberships/my-invitations — Student's incoming recruitment invitations
router.get('/my-invitations', authenticateToken, async (req, res, next) => {
    try {
        const [rows] = await db.query(
            `SELECT i.*, c.name AS club_name, c.tagline, c.member_count,
                    cat.name AS category_name, cat.accent AS category_accent,
                    u.full_name AS invited_by_name, u.avatar_url AS invited_by_avatar
             FROM invitations i
             JOIN clubs c ON i.club_id = c.id
             JOIN categories cat ON c.category_id = cat.id
             JOIN users u ON i.invited_by = u.id
             WHERE i.invited_user_id = ?
             ORDER BY FIELD(i.status, 'pending', 'accepted', 'declined', 'expired'), i.created_at DESC`,
            [req.user.id]
        );
        res.json({ invitations: rows });
    } catch (err) {
        next(err);
    }
});

// POST /api/memberships/join-request/:requestId/approve — Atomic ACID transaction!
router.post('/join-request/:requestId/approve', authenticateToken, async (req, res, next) => {
    const requestId = parsePositiveInt(req.params.requestId);
    if (!requestId) return res.status(400).json({ message: 'Invalid request ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [reqs] = await conn.query(
            `SELECT jr.*, c.name AS club_name, c.leader_id
             FROM join_requests jr
             JOIN clubs c ON jr.club_id = c.id
             WHERE jr.id = ? FOR UPDATE`,
            [requestId]
        );
        if (reqs.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: 'Join request not found.' });
        }

        const jr = reqs[0];
        if (jr.status !== 'pending') {
            await conn.rollback();
            return res.status(400).json({ message: 'This request has already been processed.' });
        }

        const auth = await canManageClub(conn, jr.club_id, req.user);
        if (!auth.ok) {
            await conn.rollback();
            return res.status(auth.status).json({ message: auth.message });
        }

        // 1. Mark request approved
        await conn.query(
            "UPDATE join_requests SET status = 'approved', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
            [req.user.id, requestId]
        );

        // 2. Insert or reactivate membership
        const [existingMem] = await conn.query(
            'SELECT id, status FROM memberships WHERE user_id = ? AND club_id = ?',
            [jr.user_id, jr.club_id]
        );
        if (existingMem.length === 0) {
            await conn.query(
                `INSERT INTO memberships (user_id, club_id, club_role, position_title, status)
                 VALUES (?, ?, 'member', ?, 'active')`,
                [jr.user_id, jr.club_id, jr.preferred_team || 'Member']
            );
            await conn.query('UPDATE clubs SET member_count = member_count + 1 WHERE id = ?', [jr.club_id]);
        } else if (existingMem[0].status !== 'active') {
            await conn.query("UPDATE memberships SET status = 'active', left_at = NULL WHERE id = ?", [existingMem[0].id]);
            await conn.query('UPDATE clubs SET member_count = member_count + 1 WHERE id = ?', [jr.club_id]);
        }

        // 3. Notify student
        await conn.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'join_approved', ?, 'club', ?)`,
            [jr.user_id, req.user.id, jr.club_id, `Congrats! Your request to join "${jr.club_name}" was approved!`]
        );

        await conn.commit();
        res.json({ message: 'Join request approved! Member count updated.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// POST /api/memberships/join-request/:requestId/reject
router.post('/join-request/:requestId/reject', authenticateToken, async (req, res, next) => {
    const requestId = parsePositiveInt(req.params.requestId);
    if (!requestId) return res.status(400).json({ message: 'Invalid request ID.' });

    try {
        const [reqs] = await db.query(
            `SELECT jr.*, c.name AS club_name FROM join_requests jr
             JOIN clubs c ON jr.club_id = c.id WHERE jr.id = ? AND jr.status = 'pending'`,
            [requestId]
        );
        if (reqs.length === 0) return res.status(404).json({ message: 'Pending join request not found.' });

        const auth = await canManageClub(db, reqs[0].club_id, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        await db.query(
            "UPDATE join_requests SET status = 'rejected', reviewed_by = ?, reviewed_at = NOW() WHERE id = ?",
            [req.user.id, requestId]
        );
        await db.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'join_rejected', ?, 'club', ?)`,
            [reqs[0].user_id, req.user.id, reqs[0].club_id, `Your request to join "${reqs[0].club_name}" was declined.`]
        );

        res.json({ message: 'Join request declined.' });
    } catch (err) {
        next(err);
    }
});

// POST /api/memberships/invitation/:invitationId/accept
router.post('/invitation/:invitationId/accept', authenticateToken, async (req, res, next) => {
    const invId = parsePositiveInt(req.params.invitationId);
    if (!invId) return res.status(400).json({ message: 'Invalid invitation ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [invs] = await conn.query(
            `SELECT i.*, c.name AS club_name FROM invitations i
             JOIN clubs c ON i.club_id = c.id
             WHERE i.id = ? AND i.invited_user_id = ? FOR UPDATE`,
            [invId, req.user.id]
        );
        if (invs.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: 'Invitation not found.' });
        }

        const inv = invs[0];
        if (inv.status !== 'pending') {
            await conn.rollback();
            return res.status(400).json({ message: 'This invitation has already been answered.' });
        }

        await conn.query("UPDATE invitations SET status = 'accepted', responded_at = NOW() WHERE id = ?", [invId]);

        const [existing] = await conn.query('SELECT id, status FROM memberships WHERE user_id = ? AND club_id = ?', [req.user.id, inv.club_id]);
        if (existing.length === 0) {
            await conn.query(
                `INSERT INTO memberships (user_id, club_id, club_role, position_title, status)
                 VALUES (?, ?, 'member', ?, 'active')`,
                [req.user.id, inv.club_id, inv.suggested_role || 'Member']
            );
            await conn.query('UPDATE clubs SET member_count = member_count + 1 WHERE id = ?', [inv.club_id]);
        } else if (existing[0].status !== 'active') {
            await conn.query("UPDATE memberships SET status = 'active', left_at = NULL WHERE id = ?", [existing[0].id]);
            await conn.query('UPDATE clubs SET member_count = member_count + 1 WHERE id = ?', [inv.club_id]);
        }

        await conn.query(
            `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
             VALUES (?, ?, 'inv_accepted', ?, 'club', ?)`,
            [inv.invited_by, req.user.id, inv.club_id, `${req.user.full_name} accepted your invitation to join "${inv.club_name}"!`]
        );

        await conn.commit();
        res.json({ message: `Awesome! You are now a member of ${inv.club_name}.` });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// POST /api/memberships/invitation/:invitationId/decline
router.post('/invitation/:invitationId/decline', authenticateToken, async (req, res, next) => {
    const invId = parsePositiveInt(req.params.invitationId);
    if (!invId) return res.status(400).json({ message: 'Invalid invitation ID.' });

    try {
        const [result] = await db.query(
            "UPDATE invitations SET status = 'declined', responded_at = NOW() WHERE id = ? AND invited_user_id = ? AND status = 'pending'",
            [invId, req.user.id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ message: 'Pending invitation not found.' });
        res.json({ message: 'Invitation declined.' });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/memberships/:clubId/leave — Student leaves a club
router.delete('/:clubId/leave', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.clubId);
    if (!clubId) return res.status(400).json({ message: 'Invalid club ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [result] = await conn.query(
            "UPDATE memberships SET status = 'inactive', left_at = NOW() WHERE club_id = ? AND user_id = ? AND status = 'active'",
            [clubId, req.user.id]
        );
        if (result.affectedRows > 0) {
            await conn.query('UPDATE clubs SET member_count = GREATEST(0, member_count - 1) WHERE id = ?', [clubId]);
        }
        await conn.commit();
        res.json({ message: 'You have left the club.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

// PUT /api/memberships/:clubId/role/:userId — Update member's club role/position
router.put('/:clubId/role/:userId', authenticateToken, async (req, res, next) => {
    const clubId = parsePositiveInt(req.params.clubId);
    const userId = parsePositiveInt(req.params.userId);
    if (!clubId || !userId) return res.status(400).json({ message: 'Invalid ID.' });

    const { club_role, position_title } = req.body;
    if (!['member', 'moderator', 'committee', 'leader'].includes(club_role)) {
        return res.status(400).json({ message: 'Invalid role.' });
    }

    try {
        const auth = await canManageClub(db, clubId, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        await db.query(
            'UPDATE memberships SET club_role = ?, position_title = ? WHERE club_id = ? AND user_id = ?',
            [club_role, position_title || 'Member', clubId, userId]
        );
        res.json({ message: 'Member role updated.' });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
