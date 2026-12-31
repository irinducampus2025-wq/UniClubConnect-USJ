// ============================================================================
//  UNITALENT USJ (CLUB & PROJECT MATCHING) — NODE.JS EXPRESS SERVER ENTRY POINT
//  File: backend/src/server.js
// ============================================================================
//  HOW FRONTEND (HTML + CSS + JS) <-> BACKEND (Node.js/Express) <-> MYSQL CONNECT:
//
//    1. Express serves the static HTML5, CSS3 & Vanilla JS frontend from
//       ../frontend at http://localhost:5000 (and also accepts requests from
//       VS Code Live Server / XAMPP Apache in development).
//    2. Frontend scripts call native fetch('/api/...') with JWT cookie/Bearer.
//    3. Express runs SECURITY MIDDLEWARE (Helmet, CORS, XSS-clean, Rate Limiter,
//       JSON parser, JWT auth) and queries MySQL via `mysql2` connection pool
//       using parameterized queries (`?` placeholders — zero SQL injection!).
//    4. Express returns clean JSON to Vanilla JS, which updates the DOM safely.
// ============================================================================

require('dotenv').config();

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
    console.warn('⚠️  WARNING: JWT_SECRET in backend/.env is weak or missing. Generate a 32+ char random string!');
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const xss = require('xss-clean');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const morgan = require('morgan');
const path = require('path');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const clubRoutes = require('./routes/clubs');
const committeeRoutes = require('./routes/committee');
const membershipRoutes = require('./routes/memberships');
const postRoutes = require('./routes/posts');
const commentRoutes = require('./routes/comments');
const eventRoutes = require('./routes/events');
const projectRoutes = require('./routes/projects');
const messageRoutes = require('./routes/messages');
const notificationRoutes = require('./routes/notifications');
const categoryRoutes = require('./routes/categories');
const uploadRoutes = require('./routes/uploads');
const contactRoutes = require('./routes/contact');
const adminRoutes = require('./routes/admin');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;

// 1. Security Headers (configured for Bootstrap CDN, Google Fonts + external JS scripts)
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdn.jsdelivr.net'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
            imgSrc: ["'self'", 'data:', 'https:', 'http:'],
            connectSrc: ["'self'", 'http://localhost:5050', 'http://127.0.0.1:5050', 'http://localhost:5000', 'http://127.0.0.1:5000', 'https:'],
        },
    },
}));

// 2. CORS (Allow Express origin + VS Code Live Server / XAMPP / localhost origins)
const allowedOrigins = (
    process.env.CLIENT_URL ||
    'http://localhost:5000,http://127.0.0.1:5500,http://localhost:5500,http://localhost:3000,http://localhost'
)
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const isDev = process.env.NODE_ENV !== 'production';
const localOriginPattern = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }
        if (isDev && (origin === 'null' || localOriginPattern.test(origin))) {
            return callback(null, true);
        }
        return callback(new Error('Blocked by CORS policy'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));

// 3. Request Parsing + Size Caps (DoS protection)
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// 4. XSS Sanitization
app.use(xss());

// 5. Rate Limiting (Global + Stricter Auth Limiter against brute-force logins)
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many requests from this IP. Please try again shortly.' },
});
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    message: { message: 'Too many login/register attempts. Please wait 15 minutes and try again.' },
});
app.use('/api', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// 6. HTTP Request Logging
if (process.env.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
}

// 7. Static Uploaded Files (avatars, club banners)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 8. Health Check Route
app.get('/api/health', async (req, res) => {
    const db = require('./config/db');
    try {
        await db.query('SELECT 1');
        res.json({ status: 'ok', database: 'connected', service: 'UniTalent USJ — Club & Project Matching API' });
    } catch (err) {
        res.status(503).json({
            status: 'error',
            database: 'disconnected',
            hint: 'Start MySQL in XAMPP and import database/schema.sql via phpMyAdmin',
        });
    }
});

// 9. Mount REST API Routers
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/committee', committeeRoutes);
app.use('/api/memberships', membershipRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// 10. Serve Pure HTML, CSS & Vanilla JS Frontend
const frontendDir = path.join(__dirname, '../../frontend');
app.use(express.static(frontendDir, { extensions: ['html'] }));

// 11. 404 & Error Handling (MUST be registered LAST)
app.use(notFound);
app.use(errorHandler);

app.listen(PORT, () => {
    console.log('');
    console.log('==============================================================');
    console.log(`  🚀 UniTalent USJ — Club & Project Matching on http://localhost:${PORT}`);
    console.log(`  🩺 Health check: http://localhost:${PORT}/api/health`);
    console.log('==============================================================');
    console.log('');
});
