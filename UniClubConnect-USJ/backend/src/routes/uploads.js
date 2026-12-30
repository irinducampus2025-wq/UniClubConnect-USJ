// ============================================================
// UPLOAD ROUTES
// Handles: Avatar uploads, club cover/logo uploads
// ============================================================

const express = require('express');
const path = require('path');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// ============================================================
// POST /api/upload/avatar
// Upload a profile picture.
// ============================================================
// upload.single('avatar') tells Multer:
//   - Look for a single file in the "avatar" field of the multipart form.
//   - The field name must match the name attribute in the HTML form:
//     <input type="file" name="avatar" />
// ============================================================
router.post('/avatar', authenticateToken, upload.single('avatar'), async (req, res, next) => {
    // req.file is set by Multer. It contains:
    // {
    //   fieldname: 'avatar',
    //   originalname: 'myphoto.jpg',
    //   encoding: '7bit',
    //   mimetype: 'image/jpeg',
    //   destination: './uploads/',
    //   filename: 'avatar-1703000000000-abc123.jpg',
    //   path: './uploads/avatar-1703000000000-abc123.jpg',
    //   size: 102400
    // }
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
    }

    try {
        // Build the public URL for the uploaded file.
        // In production, this would be a CDN URL like https://cdn.unitalent.sjp.ac.lk/avatars/...
        const avatarUrl = `/uploads/${req.file.filename}`;
        // The frontend serves this via Express static middleware: app.use('/uploads', express.static('uploads'))

        // Update the user's avatar_url in the database.
        await db.query(
            'UPDATE users SET avatar_url = ? WHERE id = ?',
            [avatarUrl, req.user.id]
        );

        res.status(201).json({
            message: 'Avatar uploaded successfully!',
            avatar_url: avatarUrl
        });

    } catch (error) {
        // If DB update fails, we should ideally delete the uploaded file to avoid orphans.
        // Omitted here for brevity but important in production.
        next(error);
    }
});

// ============================================================
// POST /api/upload/club/:clubId/cover
// Upload a club cover image (leader only).
// ============================================================
router.post('/club/:clubId/cover', authenticateToken, upload.single('cover_image'), async (req, res, next) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded.' });
    }

    try {
        // Verify the user is the club leader.
        const [clubs] = await db.query(
            'SELECT leader_id FROM clubs WHERE id = ? AND is_active = TRUE',
            [req.params.clubId]
        );

        if (clubs.length === 0) {
            return res.status(404).json({ message: 'Club not found.' });
        }

        if (clubs[0].leader_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the club leader can update the cover image.' });
        }

        const coverUrl = `/uploads/${req.file.filename}`;

        await db.query(
            'UPDATE clubs SET cover_image_url = ? WHERE id = ?',
            [coverUrl, req.params.clubId]
        );

        res.status(201).json({ message: 'Cover image uploaded!', cover_image_url: coverUrl });

    } catch (error) {
        next(error);
    }
});

module.exports = router;
