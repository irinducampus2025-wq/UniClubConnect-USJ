// ============================================================================
//  GLOBAL ERROR HANDLER MIDDLEWARE
//  File: backend/src/middleware/errorHandler.js
// ============================================================================
//  SECURITY: Never leak SQL queries, file paths, or stack traces to clients
//  in production (Information Disclosure defense!). Log details server-side.
// ============================================================================

const notFound = (req, res) => {
    res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
    console.error('[API Error]', err.code || err.name, err.message);

    // Handle common MySQL errors with clean, user-friendly HTTP responses
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ message: 'A record with this unique value already exists.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ message: 'Referenced item does not exist.' });
    }
    if (err.code === 'ECONNREFUSED') {
        return res.status(503).json({
            message: 'Database connection failed. Please ensure MySQL is running in XAMPP / phpMyAdmin.',
        });
    }
    if (err.name === 'MulterError') {
        return res.status(400).json({ message: err.message });
    }

    const status = err.status || err.statusCode || 500;
    res.status(status).json({
        message: status >= 500 && process.env.NODE_ENV === 'production'
            ? 'An unexpected server error occurred.'
            : (err.message || 'Internal server error.'),
    });
};

module.exports = { notFound, errorHandler };
