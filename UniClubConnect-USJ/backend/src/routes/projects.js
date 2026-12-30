// ============================================================================
//  UNITALENT PROJECT MATCHING ROUTES (Full CRUD + Skill-Match Scoring)
//  File: backend/src/routes/projects.js
// ============================================================================
//  Endpoints:
//    - GET    /api/projects           (List, search, filter, skill-match score)
//    - GET    /api/projects/:id       (Single project + team members)
//    - POST   /api/projects           (Create project — any authenticated user)
//    - PUT    /api/projects/:id       (Update project — owner, club leader, or admin)
//    - DELETE /api/projects/:id       (Delete project — owner or admin)
//    - POST   /api/projects/:id/join  (Join / leave project team via transaction)
// ============================================================================

const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/db');
const { authenticateToken, optionalAuth } = require('../middleware/auth');
const {
    parsePositiveInt,
    parseStringList,
    serializeStringList,
    sanitizeUrl,
} = require('../utils/helpers');

const router = express.Router();

function computeSkillMatch(userSkills, requiredSkills) {
    const reqList = parseStringList(requiredSkills);
    if (!reqList.length) {
        return { matched_skills: [], match_score: 0 };
    }
    const userLower = new Set(parseStringList(userSkills).map((s) => s.toLowerCase()));
    if (!userLower.size) {
        return { matched_skills: [], match_score: 0 };
    }
    const matched = reqList.filter((skill) => userLower.has(skill.toLowerCase()));
    const score = Math.round((matched.length / reqList.length) * 100);
    return { matched_skills: matched, match_score: score };
}

function formatProjectRow(row, userSkills = []) {
    const required = parseStringList(row.required_skills);
    const { matched_skills, match_score } = computeSkillMatch(userSkills, required);
    return {
        ...row,
        required_skills: required,
        team_size: Number(row.team_size || 4),
        current_members: Number(row.current_members || 1),
        is_member: Boolean(row.is_member),
        matched_skills,
        match_score,
    };
}

// GET /api/projects — List & filter campus/club projects with live skill-matching
router.get('/', optionalAuth, async (req, res, next) => {
    const { search, status, category, skill, club_id, sort = 'match' } = req.query;
    try {
        let userSkills = [];
        if (req.user) {
            const [uRows] = await db.query('SELECT skills FROM users WHERE id = ?', [req.user.id]);
            if (uRows.length) userSkills = parseStringList(uRows[0].skills);
        }

        let sql = `
            SELECT p.*,
                   u.full_name AS owner_name,
                   u.faculty AS owner_faculty,
                   u.avatar_url AS owner_avatar,
                   c.name AS club_name
                   ${req.user ? ', (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?) AS is_member' : ', 0 AS is_member'}
            FROM projects p
            JOIN users u ON p.owner_id = u.id
            LEFT JOIN clubs c ON p.club_id = c.id
            WHERE 1 = 1
        `;
        const params = [];
        if (req.user) params.push(req.user.id);

        if (status && ['recruiting', 'in_progress', 'completed'].includes(status)) {
            sql += ' AND p.status = ?';
            params.push(status);
        }
        if (category) {
            sql += ' AND p.category = ?';
            params.push(category);
        }
        if (club_id && parsePositiveInt(club_id)) {
            sql += ' AND p.club_id = ?';
            params.push(parsePositiveInt(club_id));
        }
        if (skill) {
            sql += ' AND p.required_skills LIKE ?';
            params.push(`%${skill.trim()}%`);
        }
        if (search) {
            const like = `%${search.trim()}%`;
            sql += ' AND (p.title LIKE ? OR p.summary LIKE ? OR p.description LIKE ? OR p.required_skills LIKE ? OR IFNULL(c.name, "") LIKE ?)';
            params.push(like, like, like, like, like);
        }

        sql += ' ORDER BY p.created_at DESC LIMIT 60';

        const [rows] = await db.query(sql, params);
        const projectIds = rows.map((r) => r.id);

        const membersMap = {};
        if (projectIds.length) {
            const [memRows] = await db.query(
                `SELECT pm.project_id, pm.user_id, pm.role_in_project, u.full_name, u.avatar_url
                 FROM project_members pm
                 JOIN users u ON pm.user_id = u.id
                 WHERE pm.project_id IN (?)
                 ORDER BY pm.joined_at ASC`,
                [projectIds]
            );
            for (const m of memRows) {
                if (!membersMap[m.project_id]) membersMap[m.project_id] = [];
                membersMap[m.project_id].push(m);
            }
        }

        let projects = rows.map((r) => ({
            ...formatProjectRow(r, userSkills),
            members: membersMap[r.id] || [],
        }));

        if (sort === 'match' && req.user && userSkills.length) {
            projects.sort((a, b) => b.match_score - a.match_score || new Date(b.created_at) - new Date(a.created_at));
        } else if (sort === 'deadline') {
            projects.sort((a, b) => {
                if (!a.deadline && !b.deadline) return 0;
                if (!a.deadline) return 1;
                if (!b.deadline) return -1;
                return new Date(a.deadline) - new Date(b.deadline);
            });
        } else if (sort === 'open_slots') {
            projects.sort((a, b) => (b.team_size - b.current_members) - (a.team_size - a.current_members));
        }

        res.json({ projects, user_skills: userSkills });
    } catch (err) {
        next(err);
    }
});

// GET /api/projects/:id — Project details & roster
router.get('/:id', optionalAuth, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid project ID.' });

    try {
        let userSkills = [];
        if (req.user) {
            const [uRows] = await db.query('SELECT skills FROM users WHERE id = ?', [req.user.id]);
            if (uRows.length) userSkills = parseStringList(uRows[0].skills);
        }

        const [rows] = await db.query(
            `SELECT p.*,
                    u.full_name AS owner_name,
                    u.faculty AS owner_faculty,
                    u.avatar_url AS owner_avatar,
                    c.name AS club_name
                    ${req.user ? ', (SELECT COUNT(*) FROM project_members pm WHERE pm.project_id = p.id AND pm.user_id = ?) AS is_member' : ', 0 AS is_member'}
             FROM projects p
             JOIN users u ON p.owner_id = u.id
             LEFT JOIN clubs c ON p.club_id = c.id
             WHERE p.id = ?`,
            req.user ? [req.user.id, id] : [id]
        );
        if (!rows.length) return res.status(404).json({ message: 'Project not found.' });

        const [members] = await db.query(
            `SELECT pm.user_id, pm.role_in_project, pm.joined_at, u.full_name, u.faculty, u.avatar_url, u.headline
             FROM project_members pm
             JOIN users u ON pm.user_id = u.id
             WHERE pm.project_id = ?
             ORDER BY pm.joined_at ASC`,
            [id]
        );

        res.json({
            project: {
                ...formatProjectRow(rows[0], userSkills),
                members,
            },
        });
    } catch (err) {
        next(err);
    }
});

// POST /api/projects — Create a new project seeking student collaborators
router.post(
    '/',
    authenticateToken,
    [
        body('title').trim().isLength({ min: 4, max: 160 }).withMessage('Project title must be 4–160 characters.'),
        body('description').trim().isLength({ min: 15, max: 3000 }).withMessage('Description must be at least 15 characters.'),
        body('summary').optional({ checkFalsy: true }).trim().isLength({ max: 260 }),
        body('category').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
        body('team_size').optional().isInt({ min: 2, max: 30 }).withMessage('Team size must be between 2 and 30.'),
        body('status').optional().isIn(['recruiting', 'in_progress', 'completed']),
    ],
    async (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });

        const {
            title,
            summary = null,
            description,
            club_id = null,
            category = 'Web Development',
            required_skills = [],
            team_size = 4,
            status = 'recruiting',
            deadline = null,
            repo_url = null,
        } = req.body;

        const safeClubId = club_id ? parsePositiveInt(club_id) : null;
        const safeDeadline = deadline && /^\d{4}-\d{2}-\d{2}$/.test(String(deadline)) ? deadline : null;

        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();

            const [result] = await conn.query(
                `INSERT INTO projects
                 (title, summary, description, club_id, owner_id, category, required_skills, team_size, current_members, status, deadline, repo_url)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
                [
                    title.trim(),
                    summary ? summary.trim() : description.trim().slice(0, 140),
                    description.trim(),
                    safeClubId,
                    req.user.id,
                    category,
                    serializeStringList(required_skills),
                    Number(team_size) || 4,
                    status,
                    safeDeadline,
                    sanitizeUrl(repo_url),
                ]
            );

            await conn.query(
                `INSERT INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, 'Project Lead')`,
                [result.insertId, req.user.id]
            );

            await conn.commit();

            const [created] = await db.query(
                `SELECT p.*, u.full_name AS owner_name, c.name AS club_name, 1 AS is_member
                 FROM projects p
                 JOIN users u ON p.owner_id = u.id
                 LEFT JOIN clubs c ON p.club_id = c.id
                 WHERE p.id = ?`,
                [result.insertId]
            );

            res.status(201).json({
                message: 'Project published to UniTalent Matching!',
                project: formatProjectRow(created[0]),
            });
        } catch (err) {
            await conn.rollback();
            next(err);
        } finally {
            conn.release();
        }
    }
);

// PUT /api/projects/:id — Update project details (owner or admin)
router.put('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid project ID.' });

    try {
        const [rows] = await db.query('SELECT * FROM projects WHERE id = ?', [id]);
        if (!rows.length) return res.status(404).json({ message: 'Project not found.' });
        const project = rows[0];

        if (project.owner_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the project owner or an admin can edit this project.' });
        }

        const sets = [];
        const vals = [];
        const simpleFields = ['title', 'summary', 'description', 'category'];
        for (const f of simpleFields) {
            if (req.body[f] !== undefined && String(req.body[f]).trim() !== '') {
                sets.push(`\`${f}\` = ?`);
                vals.push(String(req.body[f]).trim());
            }
        }
        if (req.body.status && ['recruiting', 'in_progress', 'completed'].includes(req.body.status)) {
            sets.push('`status` = ?');
            vals.push(req.body.status);
        }
        if (req.body.team_size !== undefined) {
            const ts = Math.max(project.current_members, Math.min(30, Number(req.body.team_size) || project.team_size));
            sets.push('`team_size` = ?');
            vals.push(ts);
        }
        if (req.body.required_skills !== undefined) {
            sets.push('`required_skills` = ?');
            vals.push(serializeStringList(req.body.required_skills));
        }
        if (req.body.club_id !== undefined) {
            sets.push('`club_id` = ?');
            vals.push(req.body.club_id ? parsePositiveInt(req.body.club_id) : null);
        }
        if (req.body.deadline !== undefined) {
            sets.push('`deadline` = ?');
            vals.push(req.body.deadline && /^\d{4}-\d{2}-\d{2}$/.test(String(req.body.deadline)) ? req.body.deadline : null);
        }
        if (req.body.repo_url !== undefined) {
            sets.push('`repo_url` = ?');
            vals.push(sanitizeUrl(req.body.repo_url));
        }

        if (!sets.length) return res.status(400).json({ message: 'No valid fields to update.' });

        vals.push(id);
        await db.query(`UPDATE projects SET ${sets.join(', ')} WHERE id = ?`, vals);
        const [updated] = await db.query(
            `SELECT p.*, u.full_name AS owner_name, c.name AS club_name
             FROM projects p
             JOIN users u ON p.owner_id = u.id
             LEFT JOIN clubs c ON p.club_id = c.id
             WHERE p.id = ?`,
            [id]
        );
        res.json({ message: 'Project updated successfully.', project: formatProjectRow(updated[0]) });
    } catch (err) {
        next(err);
    }
});

// DELETE /api/projects/:id — Delete a project (owner or admin)
router.delete('/:id', authenticateToken, async (req, res, next) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) return res.status(400).json({ message: 'Invalid project ID.' });

    try {
        const [rows] = await db.query('SELECT owner_id FROM projects WHERE id = ?', [id]);
        if (!rows.length) return res.status(404).json({ message: 'Project not found.' });
        if (rows[0].owner_id !== req.user.id && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Only the project owner or an admin can delete this project.' });
        }

        await db.query('DELETE FROM projects WHERE id = ?', [id]);
        res.json({ message: 'Project deleted.' });
    } catch (err) {
        next(err);
    }
});

// POST /api/projects/:id/join — Join or leave a project team atomically
router.post('/:id/join', authenticateToken, async (req, res, next) => {
    const projectId = parsePositiveInt(req.params.id);
    if (!projectId) return res.status(400).json({ message: 'Invalid project ID.' });

    const roleInProject = String(req.body?.role_in_project || 'Contributor').trim().slice(0, 80) || 'Contributor';
    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [projects] = await conn.query(
            'SELECT id, title, owner_id, team_size, current_members, status FROM projects WHERE id = ? FOR UPDATE',
            [projectId]
        );
        if (!projects.length) {
            await conn.rollback();
            return res.status(404).json({ message: 'Project not found.' });
        }
        const project = projects[0];

        if (project.owner_id === req.user.id) {
            await conn.rollback();
            return res.status(400).json({ message: 'You are the Project Lead for this project.' });
        }

        const [existing] = await conn.query(
            'SELECT id FROM project_members WHERE project_id = ? AND user_id = ?',
            [projectId, req.user.id]
        );

        let isMember;
        if (existing.length > 0) {
            await conn.query('DELETE FROM project_members WHERE id = ?', [existing[0].id]);
            await conn.query('UPDATE projects SET current_members = GREATEST(1, current_members - 1) WHERE id = ?', [projectId]);
            isMember = false;
        } else {
            if (project.status !== 'recruiting') {
                await conn.rollback();
                return res.status(400).json({ message: 'This project is no longer recruiting new teammates.' });
            }
            if (project.current_members >= project.team_size) {
                await conn.rollback();
                return res.status(400).json({ message: 'This project team is already full.' });
            }
            await conn.query(
                'INSERT INTO project_members (project_id, user_id, role_in_project) VALUES (?, ?, ?)',
                [projectId, req.user.id, roleInProject]
            );
            await conn.query('UPDATE projects SET current_members = current_members + 1 WHERE id = ?', [projectId]);
            await conn.query(
                `INSERT INTO notifications (recipient_id, actor_id, type, related_id, related_type, message)
                 VALUES (?, ?, 'project_join', ?, 'project', ?)`,
                [project.owner_id, req.user.id, projectId, `${req.user.full_name} joined your project "${project.title}" as ${roleInProject}!`]
            );
            isMember = true;
        }

        const [after] = await conn.query('SELECT current_members FROM projects WHERE id = ?', [projectId]);
        await conn.commit();

        res.json({
            message: isMember ? 'Joined project team! Say hello to the project lead.' : 'You left the project team.',
            is_member: isMember,
            current_members: after[0].current_members,
        });
    } catch (err) {
        await conn.rollback();
        next(err);
    } finally {
        conn.release();
    }
});

module.exports = router;
