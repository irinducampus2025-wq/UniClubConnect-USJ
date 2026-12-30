// ============================================================
// FILE UPLOAD MIDDLEWARE (Multer)
// ============================================================
// Multer is a middleware for handling multipart/form-data (file uploads).
// It parses the incoming request and makes uploaded files available on req.files.
//
// HOW it works:
// 1. Client sends a POST request with Content-Type: multipart/form-data
//    containing a file field (e.g., <input type="file" name="avatar" />).
// 2. Multer intercepts the request BEFORE it reaches the route handler.
// 3. Multer parses the multipart data, saves the file to disk/memory,
//    and attaches file info to req.files (single file) or req.files (array).
// 4. The route handler can then access req.files to get file details.
//
// WHY Multer over alternatives?
//   - express-fileupload: Simpler API but less configurable, no storage engine abstraction.
//   - formidable: More low-level, handles parsing well but no Express integration.
//   - Multer (our choice): Industry standard, Express-native, configurable storage
//     (disk/memory/S3), file filtering, size limits. Best balance of power and ease.
// ============================================================

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ============================================================
// CONFIGURE THE STORAGE ENGINE
// ============================================================
// Multer supports multiple storage engines:
//   - diskStorage: saves files to the filesystem.
//   - memoryStorage: keeps files in RAM as Buffer (good for cloud upload, e.g., S3).
//   - Custom storage: implement the StorageEngine interface for full control.
//
// We use diskStorage because we're saving to local filesystem.
// In production, you'd use S3 or Cloudinary instead.
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        // cb = callback: (error, path). Called by Multer to ask "where should I save this?"
        const uploadDir = process.env.UPLOAD_PATH || './uploads';

        // Ensure the uploads directory exists.
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
            // recursive: true creates nested directories if needed (like mkdir -p).
        }

        cb(null, uploadDir);
        // null = no error. uploadDir = where to save the file.
    },

    filename: (req, file, cb) => {
        // Generate a unique filename to prevent collisions.
        // Format: fieldname-timestamp-random.ext
        // Example: avatar-1703000000000-abc123.jpg
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);  // ".jpg" from "profile.jpg"
        const basename = path.basename(file.originalname, ext);  // "profile" from "profile.jpg"

        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
        // WHY this format? The timestamp + random number makes collisions virtually
        // impossible. The fieldname prefix helps identify what the file was for.
    }
});

// ============================================================
// FILE FILTER
// ============================================================
// Reject files that don't match allowed types.
// WHY filter? A user could upload an executable (.exe) disguised as an image,
// and if the server later serves it, it becomes a security risk.
const fileFilter = (req, file, cb) => {
    // file.mimetype: the MIME type detected from the file header (not the extension).
    // Examples: "image/jpeg", "image/png", "image/gif", "video/mp4"
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
        // null = no error, true = accept the file.
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, GIF, WebP images and MP4 videos are allowed.'), false);
        // false = reject the file.
    }
};

// ============================================================
// CREATE THE MIDDLEWARE
// ============================================================
const upload = multer({
    storage:       storage,
    fileFilter:    fileFilter,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024,
        // Max file size in bytes. 5 * 1024 * 1024 = 5MB.
        // WHY 5MB? Large enough for decent-quality images, small enough to not
        // exhaust server disk. For video, you'd want a CDN instead.
        files: 1
        // Max number of files per request. 1 = single file upload.
        // Use upload.array('photos', 5) for multiple files.
    }
});

module.exports = upload;
