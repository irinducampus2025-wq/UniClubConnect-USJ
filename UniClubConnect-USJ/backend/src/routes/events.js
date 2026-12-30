// ============================================================================
//  CLUB EVENTS & RSVP ROUTES
//  File: backend/src/routes/events.js
// ============================================================================
//  Provides FULL CRUD operations (CSC 1051 rubric requirement!) on events:
//    - GET    /api/events            (List & filter upcoming/all events)
//    - POST   /api/events            (Club leader/admin creates event)
//    - PUT    /api/events/:id        (Update event)
//    - DELETE /api/events/:id        (Delete event)
//    - POST   /api/events/:id/rsvp   (Student toggles RSVP with transaction)
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const { canManageClub, parsePositiveInt, sanitizeUrl } = require('../utils/helpers');

const router = express.Router();

// GET /api/events — Public list of campus events with optional club/search filter
router.get('/', optionalAuth, async (req, res, next) => {
    const { club_id, search, upcoming, category } = req.query;
    try {
        let sql = `
            SELECT e.*, c.name AS club_name, c.logo_url AS club_logo,
                   cat.name AS club_category, u.full_name AS creator_name
                   ${req.user ? ', (SELECT COUNT(*) FROM event_rsvps r WHERE r.event_id = e.id AND r.user_id = ?) AS is_rsvped' : ', 0 AS is_rsvped'}
            FROM events e
            JOIN clubs c ON e.club_id = c.id
            JOIN categories cat ON c.category_id = cat.id
            JOIN users u ON e.created_by = u.id
            WHERE c.is_active = 1
        `;
        const params = [];
        if (req.user) params.push(req.user.id);

        if (club_id && parsePositiveInt(club_id)) {
            sql += ' AND e.club_id = ?';
            params.push(parsePositiveInt(club_id));
        }
        if (category) {
            sql += ' AND e.category = ?';
            params.push(category);
        }
        if (upcoming === 'true') {
            sql += ' AND e.event_date >= NOW()';
        }
        if (search) {
            sql += ' AND (e.title LIKE ? OR e.description LIKE ? OR c.name LIKE ?)';
            const like = `%${search.trim()}%`;
            params.push(like, like, like);
        }

        sql += ' ORDER BY e.event_date ASC LIMIT 60';

        const [rows] = await db.query(sql, params);
        res.json({
            events: rows.map((r) => ({ ...r, is_rsvped: Boolean(r.is_rsvped) })),
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/events — Create a new club event
router.post(
    '/',
    authenticateToken,
    [
        body('club_id').isInt({ min: 1 }).withMessage('Valid club is required.'),
        body('title').trim().isLength({ min: 3, max: 180 }).withMessage('Title must be 3–180 characters.'),
        body('description').trim().isLength({ min: 10, max: 3000 }).withMessage('Description must be at least 10 characters.'),
        body('event_date').notEmpty().withMessage('Event date & time is required.'),
        body('location').trim().isLength({ min: 2, max: 200 }).withMessage('Location is required.'),
        body('event_mode').optional().isIn(['in_person', 'online', 'hybrid']),
        body('capacity').optional().isInt({ min: 1, max: 10000 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const clubId = Number(req.body.club_id);
        try {
            const auth = await canManageClub(db, clubId, req.user);
            if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

            const {
                title,
                description,
                event_date,
                location,
                event_mode = 'in_person',
                category = 'Workshop',
                capacity = 100,
                cover_image = null,
            } = req.body;

            const safeDate = new Date(event_date);
            if (Number.isNaN(safeDate.getTime())) {
                return res.status(400).json({ message: 'Invalid event date.' });
            }

            const [result] = await db.query(
                `INSERT INTO events (club_id, created_by, title, description, event_date, location, event_mode, category, capacity, cover_image)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [clubId, req.user.id, title, description, safeDate, location, event_mode, category, capacity, sanitizeUrl(cover_image)]
            );

            const [created] = await db.query(
                `SELECT e.*, c.name AS club_name FROM events e JOIN clubs c ON e.club_id = c.id WHERE e.id = ?`,
                [result.insertId]
            );
            res.status(201).json({ message: 'Event created successfully!', event: created[0] });
        } catch (err) {
            next(err);
        }
    }
);

// PUT /api/events/:id — Update an existing event
router.put('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid event ID.' });

    try {
        const [rows] = await db.query('SELECT * FROM events WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Event not found.' });

        const auth = await canManageClub(db, rows[0].club_id, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        const allowed = ['title', 'description', 'location', 'event_mode', 'category', 'capacity'];
        const sets = [];
        const vals = [];
        for (const key of allowed) {
            if (req.body[key] !== undefined) {
                sets.push(`\`${key}\` = ?`);
                vals.push(req.body[key]);
            }
        }
        if (req.body.event_date) {
            const d = new Date(req.body.event_date);
            if (!Number.isNaN(d.getTime())) {
                sets.push('`event_date` = ?');
                vals.push(d);
            }
        }
        if (req.body.cover_image !== undefined) {
            sets.push('`cover_image` = ?');
            vals.push(sanitizeUrl(req.body.cover_image));
        }
        if (sets.length === 0) return res.status(400).json({ message: 'No fields to update.' });

        vals.push(id);
        await db.query(`UPDATE events SET ${sets.join(', ')} WHERE id = ?`, vals);
        const [updated] = await db.query('SELECT * FROM events WHERE id = ?', [id]);
        res.json({ message: 'Event updated.', event: updated[0] });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/events/:id — Delete an event
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid event ID.' });

    try {
        const [rows] = await db.query('SELECT club_id FROM events WHERE id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ message: 'Event not found.' });

        const auth = await canManageClub(db, rows[0].club_id, req.user);
        if (!auth.ok) return res.status(auth.status).json({ message: auth.message });

        await db.query('DELETE FROM events WHERE id = ?', [id]);
        res.json({ message: 'Event deleted.' });
    } catch (err) {
        next(err);
    }
});

// POST /api/events/:id/rsvp — Toggle student RSVP using ACID transaction
router.post('/:id/rsvp', authenticateToken, async (req, res, next) => {
    const eventId = parsePositiveInt(req.params.id);
    if (!eventId) return res.status(400).json({ message: 'Invalid event ID.' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [events] = await conn.query('SELECT id, title, capacity, rsvp_count FROM events WHERE id = ? FOR UPDATE', [eventId]);
        if (events.length === 0) {
            await conn.rollback();
            return res.status(404).json({ message: 'Event not found.' });
        }

        const [existing] = await conn.query(
            'SELECT id FROM event_rsvps WHERE event_id = ? AND user_id = ?',
            [eventId, req.user.id]
        );

        let isRsvped;
        if (existing.length > 0) {
            await conn.query('DELETE FROM event_rsvps WHERE id = ?', [existing[0].id]);
            await conn.query('UPDATE events SET rsvp_count = GREATEST(0, rsvp_count - 1) WHERE id = ?', [eventId]);
            isRsvped = false;
        } else {
            if (events[0].capacity && events[0].rsvp_count >= events[0].capacity) {
                await conn.rollback();
                return res.status(400).json({ message: 'This event has reached full capacity.' });
            }
            await conn.query('INSERT INTO event_rsvps (event_id, user_id) VALUES (?, ?)', [eventId, req.user.id]);
            await conn.query('UPDATE events SET rsvp_count = rsvp_count + 1 WHERE id = ?', [eventId]);
            isRsvped = true;
        }

        const [after] = await conn.query('SELECT rsvp_count FROM events WHERE id = ?', [eventId]);
        await conn.commit();

        res.json({
            message: isRsvped ? 'RSVP confirmed! See you there.' : 'RSVP cancelled.',
            is_rsvped: isRsvped,
            rsvp_count: after[0].rsvp_count,
        });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
