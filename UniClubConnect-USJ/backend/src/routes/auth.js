// ============================================================================
//  AUTHENTICATION ROUTES
//  File: backend/src/routes/auth.js
// ============================================================================
//  Endpoints:
//    POST /api/auth/register — Create student or club_leader account
//    POST /api/auth/login    — Authenticate & issue JWT (cookie + Bearer)
//    POST /api/auth/logout   — Clear HttpOnly auth cookie
//    GET  /api/auth/me       — Return current authenticated user
//
//  SECURITY HIGHLIGHTS:
//    - Passwords hashed with bcrypt (cost factor 10 -> ~100ms per hash, slows brute force).
//    - Public registration strictly blocks `role: 'admin'` (Privilege Escalation defense!).
//    - Generic login error ("Invalid email or password") prevents User Enumeration attacks.
//    - express-validator validates & normalizes email, name, password strength.
//    - Rate limiting applied in server.js to block credential stuffing.
// ============================================================================

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, getAuthCookieOptions, USER_SAFE_COLS } = require('../middleware/auth');
const { formatUserRow, serializeStringList } = require('../utils/helpers');

const router = express.Router();

function signTokens(user) {
    const accessToken = jwt.sign(
        { userId: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
    const refreshToken = jwt.sign(
        { userId: user.id, type: 'refresh' },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' }
    );
    return { accessToken, refreshToken };
}

// POST /api/auth/register
router.post(
    '/register',
    [
        body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name must be 2–100 characters.'),
        body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters long.')
            .matches(/[A-Za-z]/)
            .withMessage('Password must contain at least one letter.')
            .matches(/\d/)
            .withMessage('Password must contain at least one number.'),
        body('role')
            .optional()
            .isIn(['student', 'club_leader'])
            .withMessage('Role must be student or club_leader.'),
        body('faculty').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
        body('department').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
        body('year_of_study').optional({ checkFalsy: true }).isIn(['1st Year', '2nd Year', '3rd Year', '4th Year', 'Alumni', 'Staff']),
        body('student_index').optional({ checkFalsy: true }).trim().isLength({ max: 40 }),
        body('headline').optional({ checkFalsy: true }).trim().isLength({ max: 160 }),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg, errors: errors.array() });
        }

        const {
            full_name,
            email,
            password,
            role = 'student',
            faculty = 'Faculty of Computing',
            department = null,
            year_of_study = '1st Year',
            student_index = null,
            headline = null,
            skills = [],
            availability = 'open_to_join',
        } = req.body;

        // Defense in depth: never allow self-registration as admin
        const safeRole = role === 'club_leader' ? 'club_leader' : 'student';

        try {
            const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
            if (existing.length > 0) {
                return res.status(409).json({ message: 'An account with this email already exists.' });
            }

            const passwordHash = await bcrypt.hash(password, 10);
            const safeSkills = serializeStringList(skills);
            const safeHeadline = headline || (safeRole === 'club_leader'
                ? `Club Leader • ${faculty}`
                : `${year_of_study} Student • ${faculty}`);

            const [result] = await db.query(
                `INSERT INTO users
                 (full_name, email, password_hash, role, student_index, faculty, department, year_of_study, headline, skills, availability, is_verified, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
                [full_name, email, passwordHash, safeRole, student_index, faculty, department, year_of_study, safeHeadline, safeSkills, availability]
            );

            const [createdRows] = await db.query(`SELECT ${USER_SAFE_COLS} FROM users WHERE id = ?`, [result.insertId]);
            const user = formatUserRow(createdRows[0]);
            const tokens = signTokens(user);

            // Set HttpOnly cookie for XSS-resistant browser sessions
            res.cookie('ucc_token', tokens.accessToken, getAuthCookieOptions());

            return res.status(201).json({
                message: 'Welcome to UniTalent USJ! Your account has been created.',
                user,
                tokens,
            });
        } catch (err) {
            return next(err);
        }
    }
);

// POST /api/auth/login
router.post(
    '/login',
    [
        body('email').isEmail().normalizeEmail().withMessage('Please enter a valid email address.'),
        body('password').notEmpty().withMessage('Password is required.'),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ message: errors.array()[0].msg });
        }

        const { email, password } = req.body;

        try {
            const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
            if (rows.length === 0) {
                return res.status(401).json({ message: 'Invalid email or password.' });
            }

            const userRow = rows[0];
            if (!userRow.is_active) {
                return res.status(403).json({ message: 'This account has been suspended. Please contact an administrator.' });
            }

            // Constant-time bcrypt comparison prevents timing attacks
            const isMatch = await bcrypt.compare(password, userRow.password_hash);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid email or password.' });
            }

            const user = formatUserRow(userRow);
            const tokens = signTokens(user);

            res.cookie('ucc_token', tokens.accessToken, getAuthCookieOptions());

            return res.json({
                message: `Welcome back, ${user.full_name}!`,
                user,
                tokens,
            });
        } catch (err) {
            return next(err);
        }
    }
);

// POST /api/auth/logout
router.post('/logout', (req, res) => {
    res.clearCookie('ucc_token', { path: '/' });
    res.json({ message: 'Logged out successfully.' });
});

// GET /api/auth/me
router.get('/me', authenticateToken, async (req, res, next) => {
    try {
        // Return fresh memberships summary alongside user profile
        const [clubs] = await db.query(
            `SELECT m.club_id, m.club_role, m.position_title, c.name AS club_name, c.logo_url
             FROM memberships m
             JOIN clubs c ON m.club_id = c.id
             WHERE m.user_id = ? AND m.status = 'active'`,
            [req.user.id]
        );
        res.json({ user: { ...req.user, joined_clubs: clubs } });
    } catch (err) {
        next(err);
    }
});

module.exports = router;
