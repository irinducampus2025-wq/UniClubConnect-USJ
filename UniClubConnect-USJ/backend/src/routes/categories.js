// ============================================================================
//  CATEGORY ROUTES (Matches phpMyAdmin schema: id, name, slug, description, icon, accent)
//  File: backend/src/routes/categories.js
// ============================================================================

const express = require('express');
const db = require('../config/db');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { parsePositiveInt } = require('../utils/helpers');

const router = express.Router();

// GET /api/categories — Public list of club categories
router.get('/', async (req, res, next) => {
    try {
        const [categories] = await db.query(
            'SELECT id, name, slug, description, icon, accent FROM categories ORDER BY id ASC'
        );
        res.json({ categories });
    } catch (err) {
        next(err);
    }
});

// GET /api/categories/:id
router.get('/:id', async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid category ID.' });

    try {
        const [rows] = await db.query(
            'SELECT id, name, slug, description, icon, accent FROM categories WHERE id = ?',
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ message: 'Category not found.' });
        res.json({ category: rows[0] });
    } catch (err) {
        next(err);
    }
});

// POST /api/categories — Admin only
router.post('/', authenticateToken, authorizeRoles('admin'), async (req, res, next) => {
    const { name, description = '', icon = 'sparkles', accent = '#937AFF' } = req.body;
    if (!name || name.trim().length < 2) return res.status(400).json({ message: 'Category name is required.' });
    const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    try {
        const [result] = await db.query(
            'INSERT INTO categories (name, slug, description, icon, accent) VALUES (?, ?, ?, ?, ?)',
            [name.trim(), slug, description, icon, accent]
        );
        res.status(201).json({ message: 'Category created.', id: result.insertId });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
