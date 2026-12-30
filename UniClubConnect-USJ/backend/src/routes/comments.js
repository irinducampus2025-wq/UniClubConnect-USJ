// ============================================================================
//  COMMENTS ROUTES (Nested Replies + Comment Count Sync)
//  File: backend/src/routes/comments.js
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// GET /api/comments/post/:postId
router.get('/post/:postId', async (req, res, next) => {
    const postId = parsePositiveInt(req.params.postId);
    if (!postId) return res.status(400).json({ message: 'Invalid post ID.' });

    try {
        const [rows] = await db.query(
            `SELECT c.*, u.full_name AS author_name, u.avatar_url AS author_avatar,
                    u.role AS author_role, u.faculty AS author_faculty
             FROM comments c
             JOIN users u ON c.user_id = u.id
             WHERE c.post_id = ? AND c.is_active = 1
             ORDER BY c.created_at ASC`,
            [postId]
        );
        res.json({ comments: rows });
    } catch (err) {
        next(err);
    }
});

// POST /api/comments/post/:postId
router.post(
    '/post/:postId',
    authenticateToken,
    [body('content').trim().isLength({ min: 1, max: 1500 }).withMessage('Comment cannot be empty.')],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const postId = parsePositiveInt(req.params.postId);
        if (!postId) return res.status(400).json({ message: 'Invalid post ID.' });

        const parentId = req.body.parent_comment_id ? parsePositiveInt(req.body.parent_comment_id) : null;
        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            const [posts] = await conn.query('SELECT id, user_id FROM posts WHERE id = ? AND is_active = 1', [postId]);
            if (posts.length === 0) {
                await conn.rollback();
                return res.status(404).json({ message: 'Post not found.' });
            }

            const [result] = await conn.query(
                'INSERT INTO comments (post_id, user_id, parent_comment_id, content) VALUES (?, ?, ?, ?)',
                [postId, req.user.id, parentId, req.body.content.trim()]
            );
            await conn.query('UPDATE posts SET comment_count = comment_count + 1 WHERE id = ?', [postId]);

            if (posts[0].user_id !== req.user.id) {
                await conn.query(
                    `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                     VALUES (?, ?, 'new_comment', ?, 'post', ?)`,
                    [posts[0].user_id, req.user.id, postId, `${req.user.full_name} commented on your post.`]
                );
            }

            const [created] = await conn.query(
                `SELECT c.*, u.full_name AS author_name, u.avatar_url AS author_avatar,
                        u.role AS author_role, u.faculty AS author_faculty
                 FROM comments c JOIN users u ON c.user_id = u.id WHERE c.id = ?`,
                [result.insertId]
            );
            await conn.commit();
            res.status(201).json({ message: 'Comment posted.', comment: created[0] });
        } catch (err) {
            await conn.rollback();
            next(err);
        } finally {
            conn.release();
        }
    }
);

// DELETE /api/comments/:id
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid comment ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [rows] = await conn.query('SELECT post_id, user_id FROM comments WHERE id = ? AND is_active = 1', [id]);
        if (rows.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: 'Comment not found.' });
        }
        if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
            await conn.rollback();
            return res.status(403).json({ message: 'You can only delete your own comments.' });
        }
        await conn.query('UPDATE comments SET is_active = 0 WHERE id = ?', [id]);
        await conn.query('UPDATE posts SET comment_count = GREATEST(0, comment_count - 1) WHERE id = ?', [rows[0].post_id]);
        await conn.commit();
        res.json({ message: 'Comment deleted.' });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
