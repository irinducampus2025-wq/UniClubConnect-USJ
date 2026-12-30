const db = require('../config/db');

// true = this user is allowed to see this post
module.exports = async (postId, user) => {
    const userId = user ? user.id : 0;
    const [rows] = await db.query(
        `SELECT id FROM posts WHERE id = ? AND is_active = TRUE AND (
            visibility = 'public' OR user_id = ?
            OR (visibility = 'club_only' AND club_id IN
                (SELECT club_id FROM memberships WHERE user_id = ? AND status = 'active')))`,
        [postId, userId, userId]
    );
    return rows.length > 0;
};