// ============================================================
// DATABASE CONNECTION CONFIGURATION
// ============================================================
// This file creates and exports the MySQL connection pool.
//
// WHY a connection POOL instead of a single connection?
// A pool maintains multiple reusable connections. When the server gets
// 100 simultaneous requests, the pool hands out 100 connections instead of
// creating 100 new TCP connections (slow) or queueing them.
//
// HOW it works:
// 1. On server start, the pool is created with N connections (default: 
// ============================================================
// DATABASE CONNECTION CONFIGURATION (continued)
// ============================================================
// 1. On server start, the pool is created with N connections (default: 10).
// 2. Each API request borrows a connection from the pool, runs a query, then
//    RELEASES it back — the connection is recycled for the next request.
// 3. If all connections are busy, new requests WAIT in a queue until one
//    becomes available (no dropped connections).
//
// ALTERNATIVE APPROACHES compared to a pool:
//   ❌ Single connection: One TCP connection shared across all requests.
//      Problem: concurrent queries interleave unpredictably, causes data corruption.
//   ✅ Pool (our choice): Thread-safe, concurrent, performant. Industry standard.
//   ❌ createConnection per request: Opens a new TCP connection for every query.
//      Problem: TCP handshake takes ~100ms per connection — terrible performance.
//
// SECURITY NOTE: We store credentials in .env (never in code).
// The dotenv package reads .env and populates process.env at startup.
// ============================================================

const mysql = require('mysql2');
require('dotenv').config();  // Load .env file variables into process.env

// ============================================================
// CREATE THE CONNECTION POOL
// ============================================================
// mysql2's createPool() is different from createConnection():
//   createPool()     → returns a Pool object with .getConnection(), .query(), .end()
//   createConnection() → returns a single Connection (not pooled)
//
// Pool configuration explained:
const pool = mysql.createPool({
    host:            process.env.DB_HOST || 'localhost',
    port:            Number(process.env.DB_PORT || 3306),
    user:            process.env.DB_USER || 'root',
    password:        process.env.DB_PASSWORD || '',
    database:        process.env.DB_NAME || 'unitalent_db',
    ssl:             process.env.DB_SSL === 'true' ? {minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    waitForConnections:    true,
    connectionLimit:       10,
    queueLimit:            0,
    enableKeepAlive:       true,
    keepAliveInitialDelay: 0,
    charset:               'utf8mb4',
});

// ============================================================
// PROMISE-BASED WRAPPER
// ============================================================
// mysql2's pool.query() uses callbacks by default.
// We wrap it with .promise() to get modern async/await syntax.
// This is PURELY a coding style choice — callbacks work fine too.
//
// WHY async/await over callbacks?
//   Callbacks:  query('SELECT...', (err, rows) => { ... })
//   Async/await: const rows = await query('SELECT...')
//   Async/await reads top-to-bottom like synchronous code — much cleaner.
//
// HOW the wrapper works:
// pool.promise() returns a new pool object whose .query() method
// returns a Promise. await resolves to [rows, fields] (MySQL convention).
module.exports = pool.promise();
