// ============================================================================
//  SOCIAL FEED POSTS ROUTES (LinkedIn / Facebook Style + Mentorship Q&A)
//  File: backend/src/routes/posts.js
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { parsePositiveInt, parsePagination, sanitizeUrl } = require('../utils/helpers');

const router = express.Router();

// GET /api/posts — Feed with filter by post_type, club_id, search
router.get('/', optionalAuth, async (req, res, next) => {
    const { club_id, post_type, search } = req.query;
    const { page, limit, offset } = parsePagination(req.query, 20, 50);

    try {
        let where = 'WHERE p.is_active = 1';
        const params = [];

        if (!req.user) {
            where += " AND p.visibility = 'public'";
        }
        if (club_id && parsePositiveInt(club_id)) {
            where += ' AND p.club_id = ?';
            params.push(parsePositiveInt(club_id));
        }
        if (post_type && ['general', 'announcement', 'achievement', 'event', 'question', 'idea'].includes(post_type)) {
            where += ' AND p.post_type = ?';
            params.push(post_type);
        }
        if (search) {
            const like = `%${search.trim()}%`;
            where += ' AND (p.content LIKE ? OR p.title LIKE ? OR p.tags LIKE ? OR u.full_name LIKE ?)';
            params.push(like, like, like, like);
        }

        const likedSelect = req.user
            ? `, (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ${Number(req.user.id)}) AS is_liked`
            : ', 0 AS is_liked';

        const [rows] = await db.query(
            `SELECT p.*,
                    u.full_name AS author_name, u.avatar_url AS author_avatar,
                    u.role AS author_role, u.headline AS author_headline, u.faculty AS author_faculty,
                    c.name AS club_name, cat.accent AS club_accent
                    ${likedSelect}
             FROM posts p
             JOIN users u ON p.user_id = u.id
             LEFT JOIN clubs c ON p.club_id = c.id
             LEFT JOIN categories cat ON c.category_id = cat.id
             ${where}
             ORDER BY p.created_at DESC
             LIMIT ? OFFSET ?`,
            [...params, limit, offset]
        );

        res.json({
            posts: rows.map((r) => ({ ...r, is_liked: Boolean(r.is_liked) })),
            pagination: { page, limit },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/posts — Create a new post / Q&A / announcement / idea
router.post(
    '/',
    authenticateToken,
    [
        body('content').trim().isLength({ min: 3, max: 3000 }).withMessage('Post content must be 3–3000 characters.'),
        body('title').optional({ checkFalsy: true }).trim().isLength({ max: 200 }),
        body('post_type').optional().isIn(['general', 'announcement', 'achievement', 'event', 'question', 'idea']),
        body('visibility').optional().isIn(['public', 'members_only']),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const {
            title = null,
            content,
            club_id = null,
            image_url = null,
            post_type = 'general',
            visibility = 'public',
            tags = null,
        } = req.body;

        try {
            const safeClubId = club_id ? parsePositiveInt(club_id) : null;
            const [result] = await db.query(
                `INSERT INTO posts (user_id, club_id, title, content, image_url, post_type, visibility, tags)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [req.user.id, safeClubId, title, content, sanitizeUrl(image_url), post_type, visibility, tags ? String(tags).slice(0, 255) : null]
            );

            const [created] = await db.query(
                `SELECT p.*, u.full_name AS author_name, u.avatar_url AS author_avatar,
                        u.role AS author_role, u.headline AS author_headline, u.faculty AS author_faculty,
                        c.name AS club_name
                 FROM posts p
                 JOIN users u ON p.user_id = u.id
                 LEFT JOIN clubs c ON p.club_id = c.id
                 WHERE p.id = ?`,
                [result.insertId]
            );
            res.status(201).json({ message: 'Post published!', post: { ...created[0], is_liked: false } });
        } catch (err) {
            next(err);
        }
    }
);

// PUT /api/posts/:id — Edit own post
router.put('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid post ID.' });

    try {
        const [rows] = await db.query('SELECT user_id FROM posts WHERE id = ? AND is_active = 1', [id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Post not found.' });
        if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'You can only edit your own posts.' });
        }
        await db.query(
            'UPDATE posts SET title = COALESCE(?, title), content = COALESCE(?, content) WHERE id = ?',
            [req.body.title || null, req.body.content || null, id]
        );
        res.json({ message: 'Post updated.' });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/posts/:id — Soft-delete own post (or admin)
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid post ID.' });

    try {
        const [rows] = await db.query('SELECT user_id FROM posts WHERE id = ? AND is_active = 1', [id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Post not found.' });
        if (rows[0].user_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'You can only delete your own posts.' });
        }
        await db.query('UPDATE posts SET is_active = 0 WHERE id = ?', [id]);
        res.json({ message: 'Post deleted.' });
    } catch (err) {
        next(err);
    }
});

// POST /api/posts/:id/like — Toggle like atomically
router.post('/:id/like', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid post ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();
        const [existing] = await conn.query('SELECT id FROM likes WHERE user_id = ? AND post_id = ?', [req.user.id, id]);
        let isLiked;
        if (existing.length > 0) {
            await conn.query('DELETE FROM likes WHERE id = ?', [existing[0].id]);
            await conn.query('UPDATE posts SET like_count = GREATEST(0, like_count - 1) WHERE id = ?', [id]);
            isLiked = false;
        } else {
            await conn.query('INSERT INTO likes (user_id, post_id) VALUES (?, ?)', [req.user.id, id]);
            await conn.query('UPDATE posts SET like_count = like_count + 1 WHERE id = ?', [id]);
            isLiked = true;
        }
        const [[updated]] = await conn.query('SELECT like_count FROM posts WHERE id = ?', [id]);
        await conn.commit();
        res.json({ is_liked: isLiked, like_count: updated.like_count });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
