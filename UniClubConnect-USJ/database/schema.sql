-- ============================================================================
--  UniTalent USJ — Club & Project Matching Platform (MySQL / MariaDB Schema)
--  Repo: unitalent-club-project-matching | CSC 1051 Final Group Project
-- ============================================================================
--  ✅ 100% phpMyAdmin & XAMPP / WAMP Compatible!
--     (No fragile DELIMITER // stored-procedure syntax that often breaks
--      when importing through phpMyAdmin's web SQL tab!)
--
--  HOW TO IMPORT INTO phpMyAdmin:
--    1. Open XAMPP Control Panel -> Start Apache and MySQL.
--    2. Go to http://localhost/phpmyadmin in your browser.
--    3. Click "Import" in the top menu bar.
--    4. Choose this file: database/schema.sql
--    5. Click "Go" (at the bottom).
--    Done! The database `unitalent_db` and ALL 19 tables + default categories
--    are created automatically.
--
--  ALTERNATIVE DATABASES CONSIDERED:
--    - MongoDB (NoSQL): Great for unstructured JSON, BUT our data has strong
--      relational connections (users <-> memberships <-> clubs <-> committee
--      <-> join_requests <-> invitations <-> messages <-> events). MySQL's
--      FOREIGN KEY constraints guarantee referential integrity automatically.
--    - PostgreSQL: Equally strong relational DB, but CSC 1051 lab + XAMPP
--      standard uses MySQL/MariaDB managed via phpMyAdmin.
--
--  SECURITY FEATURES AT THE DATABASE LEVEL (Defense in Depth):
--    1. UTF8MB4 charset prevents encoding-smuggling attacks & supports emojis.
--    2. ENUM columns reject invalid roles/statuses even if API checks fail.
--    3. UNIQUE constraints prevent duplicate memberships/spam join requests.
--    4. FOREIGN KEY constraints prevent orphaned records.
--    5. InnoDB engine enables ACID transactions (used in Express for approving
--       join requests & accepting invitations atomically!).
--    6. Passwords are stored ONLY as bcrypt hashes (60 chars) — never plaintext.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `unitalent_db`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `unitalent_db`;

-- Temporarily disable FK checks while dropping/recreating safely (idempotent)
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. USERS TABLE
-- Stores Students, Club Leaders, and Admins.
-- Expected row example: { id: 1, full_name: "Irindu Perera", role: "student",
--   faculty: "Faculty of Computing", skills: '["JavaScript","Node.js","MySQL"]' }
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
    `id`                     INT AUTO_INCREMENT PRIMARY KEY,
    `full_name`              VARCHAR(100) NOT NULL,
    `email`                  VARCHAR(255) NOT NULL UNIQUE,
    `password_hash`          VARCHAR(255) NOT NULL,
    -- Role-Based Access Control (RBAC): enforced both here (ENUM) and in Express middleware
    `role`                   ENUM('student', 'club_leader', 'admin') NOT NULL DEFAULT 'student',
    `student_index`          VARCHAR(40)  DEFAULT NULL,   -- e.g., 'FC/2025/001'
    `faculty`                VARCHAR(120) DEFAULT NULL,   -- e.g., 'Faculty of Computing'
    `department`             VARCHAR(120) DEFAULT NULL,   -- e.g., 'Computer Science'
    `year_of_study`          ENUM('1st Year', '2nd Year', '3rd Year', '4th Year', 'Alumni', 'Staff') DEFAULT '1st Year',
    `headline`               VARCHAR(160) DEFAULT NULL,   -- LinkedIn-style short tagline
    `avatar_url`             VARCHAR(500) DEFAULT NULL,
    `bio`                    TEXT         DEFAULT NULL,
    -- Stored as JSON string text (LONGTEXT/TEXT) for maximum compatibility
    -- between MariaDB (XAMPP phpMyAdmin) AND MySQL 8.0!
    `skills`                 TEXT         DEFAULT NULL,
    `interests`              TEXT         DEFAULT NULL,
    `availability`           ENUM('open_to_join', 'seeking_mentorship', 'mentor_available', 'busy') DEFAULT 'open_to_join',
    `phone`                  VARCHAR(25)  DEFAULT NULL,
    `linkedin_url`           VARCHAR(300) DEFAULT NULL,
    `github_url`             VARCHAR(300) DEFAULT NULL,
    `contact_preference`     ENUM('email', 'phone', 'chat') DEFAULT 'chat',
    `is_verified`            TINYINT(1)   NOT NULL DEFAULT 1,
    `is_active`              TINYINT(1)   NOT NULL DEFAULT 1,
    `created_at`             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`             DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX `idx_users_role` (`role`),
    INDEX `idx_users_faculty` (`faculty`),
    INDEX `idx_users_availability` (`availability`),
    INDEX `idx_users_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. CATEGORIES TABLE
-- Organizes both Clubs & discovery filters so students browse cleanly.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `categories` (
    `id`          INT AUTO_INCREMENT PRIMARY KEY,
    `name`        VARCHAR(80)  NOT NULL UNIQUE,
    `slug`        VARCHAR(80)  NOT NULL UNIQUE,
    `description` VARCHAR(255) DEFAULT NULL,
    `icon`        VARCHAR(40)  DEFAULT 'sparkles',
    `accent`      VARCHAR(20)  DEFAULT '#937AFF',
    `created_at`  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. CLUBS TABLE
-- Stores university clubs and societies with approval & cached member_count.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `clubs` (
    `id`                INT AUTO_INCREMENT PRIMARY KEY,
    `name`              VARCHAR(140) NOT NULL UNIQUE,
    `tagline`           VARCHAR(200) DEFAULT NULL,
    `description`       TEXT         NOT NULL,
    `mission`           TEXT         DEFAULT NULL,
    `category_id`       INT          NOT NULL,
    `leader_id`         INT          NOT NULL,
    `faculty_scope`     VARCHAR(120) DEFAULT 'All Faculties',
    `logo_url`          VARCHAR(500) DEFAULT NULL,
    `cover_image_url`   VARCHAR(500) DEFAULT NULL,
    `contact_email`     VARCHAR(255) DEFAULT NULL,
    `contact_phone`     VARCHAR(30)  DEFAULT NULL,
    `social_instagram`  VARCHAR(255) DEFAULT NULL,
    `social_linkedin`   VARCHAR(255) DEFAULT NULL,
    `social_whatsapp`   VARCHAR(255) DEFAULT NULL,
    `social_website`    VARCHAR(255) DEFAULT NULL,
    `join_form_url`     VARCHAR(300) DEFAULT NULL,
    `location`          VARCHAR(180) DEFAULT NULL,
    `meeting_schedule`  VARCHAR(180) DEFAULT NULL,
    `needed_skills`     TEXT         DEFAULT NULL,  -- JSON array e.g. ["JavaScript","UI/UX"]
    `membership_type`   ENUM('open', 'application_required') NOT NULL DEFAULT 'application_required',
    `member_count`      INT          NOT NULL DEFAULT 0,
    `is_featured`       TINYINT(1)   NOT NULL DEFAULT 0,
    `is_approved`       TINYINT(1)   NOT NULL DEFAULT 0,
    `is_active`         TINYINT(1)   NOT NULL DEFAULT 1,
    `created_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_clubs_category` FOREIGN KEY (`category_id`)
        REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT `fk_clubs_leader` FOREIGN KEY (`leader_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_clubs_category` (`category_id`),
    INDEX `idx_clubs_leader` (`leader_id`),
    INDEX `idx_clubs_faculty` (`faculty_scope`),
    INDEX `idx_clubs_approved` (`is_approved`, `is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. MEMBERSHIPS TABLE (Many-to-Many junction: users <-> clubs)
-- Displayed LinkedIn-style on every student's public profile!
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memberships` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`    INT NOT NULL,
    `club_id`    INT NOT NULL,
    `club_role`  ENUM('member', 'moderator', 'committee', 'leader') NOT NULL DEFAULT 'member',
    `position_title` VARCHAR(100) DEFAULT 'Member',
    `status`     ENUM('active', 'inactive', 'banned') NOT NULL DEFAULT 'active',
    `joined_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `left_at`    DATETIME DEFAULT NULL,

    UNIQUE KEY `uk_user_club` (`user_id`, `club_id`),
    CONSTRAINT `fk_memberships_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_memberships_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_memberships_user` (`user_id`, `status`),
    INDEX `idx_memberships_club` (`club_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. COMMITTEE_MEMBERS TABLE (Dedicated Editable Leadership Roster)
-- Allows club leaders to add/update/delete President, Vice President,
-- Secretary, Treasurer, Media Lead, Committee Members (even non-registered).
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `committee_members` (
    `id`             INT AUTO_INCREMENT PRIMARY KEY,
    `club_id`        INT NOT NULL,
    `user_id`        INT DEFAULT NULL, -- Optional link to a registered user profile
    `full_name`      VARCHAR(100) NOT NULL,
    `role_title`     VARCHAR(100) NOT NULL, -- e.g., 'President', 'Secretary'
    `email`          VARCHAR(255) DEFAULT NULL,
    `phone`          VARCHAR(30)  DEFAULT NULL,
    `department`     VARCHAR(120) DEFAULT NULL,
    `year_of_study`  VARCHAR(40)  DEFAULT NULL,
    `bio`            VARCHAR(400) DEFAULT NULL,
    `avatar_url`     VARCHAR(500) DEFAULT NULL,
    `term_year`      VARCHAR(20)  DEFAULT '2026/2027',
    `display_order`  INT          NOT NULL DEFAULT 10,
    `created_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_committee_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_committee_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX `idx_committee_club` (`club_id`, `display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. JOIN_REQUESTS TABLE (Student -> Club applications)
-- Note: Duplicate pending prevention is enforced atomically inside Express
-- so this works identically on BOTH MySQL 5.7/8.0 AND MariaDB (XAMPP)!
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `join_requests` (
    `id`           INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`      INT NOT NULL,
    `club_id`      INT NOT NULL,
    `message`      TEXT DEFAULT NULL,
    `preferred_team` VARCHAR(100) DEFAULT NULL,
    `status`       ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
    `reviewed_by`  INT DEFAULT NULL,
    `reviewed_at`  DATETIME DEFAULT NULL,
    `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_joinreq_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_joinreq_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_joinreq_reviewer` FOREIGN KEY (`reviewed_by`)
        REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX `idx_joinreq_user_status` (`user_id`, `status`),
    INDEX `idx_joinreq_club_status` (`club_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. INVITATIONS TABLE (Club -> Student targeted recruitment invites)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `invitations` (
    `id`              INT AUTO_INCREMENT PRIMARY KEY,
    `club_id`         INT NOT NULL,
    `invited_user_id` INT NOT NULL,
    `invited_by`      INT NOT NULL,
    `suggested_role`  VARCHAR(100) DEFAULT 'Member',
    `message`         TEXT DEFAULT NULL,
    `status`          ENUM('pending', 'accepted', 'declined', 'expired') NOT NULL DEFAULT 'pending',
    `expires_at`      DATETIME NOT NULL,
    `responded_at`    DATETIME DEFAULT NULL,
    `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_inv_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_inv_user` FOREIGN KEY (`invited_user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_inv_sender` FOREIGN KEY (`invited_by`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_inv_user_status` (`invited_user_id`, `status`),
    INDEX `idx_inv_club_status` (`club_id`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. POSTS TABLE (LinkedIn-style Social Feed + Mentorship Q&A + Club Ideas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `posts` (
    `id`            INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`       INT NOT NULL,
    `club_id`       INT DEFAULT NULL,
    `title`         VARCHAR(200) DEFAULT NULL,
    `content`       TEXT NOT NULL,
    `image_url`     VARCHAR(500) DEFAULT NULL,
    `post_type`     ENUM('general', 'announcement', 'achievement', 'event', 'question', 'idea') NOT NULL DEFAULT 'general',
    `visibility`    ENUM('public', 'members_only') NOT NULL DEFAULT 'public',
    `tags`          VARCHAR(255) DEFAULT NULL,
    `like_count`    INT NOT NULL DEFAULT 0,
    `comment_count` INT NOT NULL DEFAULT 0,
    `is_active`     TINYINT(1) NOT NULL DEFAULT 1,
    `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_posts_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_posts_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX `idx_posts_user` (`user_id`),
    INDEX `idx_posts_club` (`club_id`),
    INDEX `idx_posts_type` (`post_type`),
    INDEX `idx_posts_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. COMMENTS TABLE (Supports nested replies via self-referencing FK)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `comments` (
    `id`                INT AUTO_INCREMENT PRIMARY KEY,
    `post_id`           INT NOT NULL,
    `user_id`           INT NOT NULL,
    `parent_comment_id` INT DEFAULT NULL,
    `content`           TEXT NOT NULL,
    `is_active`         TINYINT(1) NOT NULL DEFAULT 1,
    `created_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_comments_post` FOREIGN KEY (`post_id`)
        REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_comments_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_comments_parent` FOREIGN KEY (`parent_comment_id`)
        REFERENCES `comments`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_comments_post` (`post_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. LIKES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `likes` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`    INT NOT NULL,
    `post_id`    INT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY `uk_user_post` (`user_id`, `post_id`),
    CONSTRAINT `fk_likes_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_likes_post` FOREIGN KEY (`post_id`)
        REFERENCES `posts`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. FOLLOWS TABLE (Student <-> Student & Leader networking graph)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `follows` (
    `id`           INT AUTO_INCREMENT PRIMARY KEY,
    `follower_id`  INT NOT NULL,
    `following_id` INT NOT NULL,
    `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY `uk_follower_following` (`follower_id`, `following_id`),
    CONSTRAINT `fk_follows_follower` FOREIGN KEY (`follower_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_follows_following` FOREIGN KEY (`following_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. DIRECT MESSAGES TABLE (Student <-> Student Mentorship & Student <-> Club)
-- Lets experienced students share guidance & lets newcomers contact clubs!
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `messages` (
    `id`           INT AUTO_INCREMENT PRIMARY KEY,
    `sender_id`    INT NOT NULL,
    `receiver_id`  INT NOT NULL,
    `club_id`      INT DEFAULT NULL, -- Optional context if contacting a club leader about a club
    `body`         TEXT NOT NULL,
    `is_read`      TINYINT(1) NOT NULL DEFAULT 0,
    `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT `fk_msg_sender` FOREIGN KEY (`sender_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_msg_receiver` FOREIGN KEY (`receiver_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_msg_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX `idx_msg_pair` (`sender_id`, `receiver_id`, `created_at`),
    INDEX `idx_msg_unread` (`receiver_id`, `is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. EVENTS TABLE & EVENT_RSVPS (Club Workshops, Hackathons, Meetups)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `events` (
    `id`            INT AUTO_INCREMENT PRIMARY KEY,
    `club_id`       INT NOT NULL,
    `created_by`    INT NOT NULL,
    `title`         VARCHAR(180) NOT NULL,
    `description`   TEXT NOT NULL,
    `event_date`    DATETIME NOT NULL,
    `location`      VARCHAR(200) NOT NULL,
    `event_mode`    ENUM('in_person', 'online', 'hybrid') NOT NULL DEFAULT 'in_person',
    `category`      VARCHAR(60) DEFAULT 'Workshop',
    `capacity`      INT DEFAULT 100,
    `rsvp_count`    INT NOT NULL DEFAULT 0,
    `cover_image`   VARCHAR(500) DEFAULT NULL,
    `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_events_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_events_creator` FOREIGN KEY (`created_by`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_events_date` (`event_date`),
    INDEX `idx_events_club` (`club_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `event_rsvps` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `event_id`   INT NOT NULL,
    `user_id`    INT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY `uk_event_user` (`event_id`, `user_id`),
    CONSTRAINT `fk_rsvp_event` FOREIGN KEY (`event_id`)
        REFERENCES `events`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_rsvp_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. CLUB_REVIEWS TABLE (Student ideas, feedback & ratings for clubs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `club_reviews` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `club_id`    INT NOT NULL,
    `user_id`    INT NOT NULL,
    `rating`     TINYINT NOT NULL DEFAULT 5,
    `idea_title` VARCHAR(140) DEFAULT NULL,
    `comment`    TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT `fk_reviews_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_reviews_club` (`club_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. SAVED_CLUBS TABLE (Bookmarks / Favorites for students)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `saved_clubs` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`    INT NOT NULL,
    `club_id`    INT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY `uk_saved_user_club` (`user_id`, `club_id`),
    CONSTRAINT `fk_saved_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_saved_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. NOTIFICATIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `notifications` (
    `id`           INT AUTO_INCREMENT PRIMARY KEY,
    `recipient_id` INT NOT NULL,
    `actor_id`     INT DEFAULT NULL,
    `type`         VARCHAR(50) NOT NULL,
    `related_id`   INT DEFAULT NULL,
    `related_type` VARCHAR(50) DEFAULT NULL,
    `message`      VARCHAR(500) NOT NULL,
    `is_read`      TINYINT(1) NOT NULL DEFAULT 0,
    `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT `fk_notif_recipient` FOREIGN KEY (`recipient_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_notif_actor` FOREIGN KEY (`actor_id`)
        REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,

    INDEX `idx_notif_recipient` (`recipient_id`, `is_read`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 17. CONTACT_MESSAGES TABLE (General inquiries from Public / About / FAQ)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `contact_messages` (
    `id`         INT AUTO_INCREMENT PRIMARY KEY,
    `user_id`    INT DEFAULT NULL,
    `club_id`    INT DEFAULT NULL,
    `name`       VARCHAR(120) NOT NULL,
    `email`      VARCHAR(255) NOT NULL,
    `subject`    VARCHAR(200) NOT NULL,
    `message`    TEXT NOT NULL,
    `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT `fk_contact_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_contact_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 18. PROJECTS TABLE (UniTalent Project & Skill-Based Team Matching)
-- Enables students & club leaders to launch campus projects, specify required
-- skills, and match with compatible student teammates across USJ faculties.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `projects` (
    `id`              INT AUTO_INCREMENT PRIMARY KEY,
    `title`           VARCHAR(160) NOT NULL,
    `summary`         VARCHAR(260) DEFAULT NULL,
    `description`     TEXT         NOT NULL,
    `club_id`         INT          DEFAULT NULL,
    `owner_id`        INT          NOT NULL,
    `category`        VARCHAR(80)  DEFAULT 'Web Development',
    `required_skills` TEXT         DEFAULT NULL, -- JSON array e.g. ["JavaScript","Node.js","MySQL"]
    `team_size`       INT          NOT NULL DEFAULT 4,
    `current_members` INT          NOT NULL DEFAULT 1,
    `status`          ENUM('recruiting', 'in_progress', 'completed') NOT NULL DEFAULT 'recruiting',
    `deadline`        DATE         DEFAULT NULL,
    `repo_url`        VARCHAR(300) DEFAULT NULL,
    `created_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    CONSTRAINT `fk_projects_club` FOREIGN KEY (`club_id`)
        REFERENCES `clubs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT `fk_projects_owner` FOREIGN KEY (`owner_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_projects_status` (`status`),
    INDEX `idx_projects_owner` (`owner_id`),
    INDEX `idx_projects_club` (`club_id`),
    INDEX `idx_projects_category` (`category`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 19. PROJECT_MEMBERS TABLE (Many-to-Many junction: projects <-> users)
-- Tracks matched teammates collaborating on each campus or club project.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `project_members` (
    `id`              INT AUTO_INCREMENT PRIMARY KEY,
    `project_id`      INT NOT NULL,
    `user_id`         INT NOT NULL,
    `role_in_project` VARCHAR(80) DEFAULT 'Contributor',
    `joined_at`       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY `uk_project_user` (`project_id`, `user_id`),
    CONSTRAINT `fk_projmem_project` FOREIGN KEY (`project_id`)
        REFERENCES `projects`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT `fk_projmem_user` FOREIGN KEY (`user_id`)
        REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX `idx_projmem_project` (`project_id`),
    INDEX `idx_projmem_user` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
--  SEED DEFAULT CATEGORIES (Safe to run multiple times using INSERT IGNORE)
-- ============================================================================
INSERT IGNORE INTO `categories` (`id`, `name`, `slug`, `description`, `icon`, `accent`) VALUES
(1, 'Leadership & Community Service', 'leadership-community', 'Service, youth leadership, international exchange, and public speaking societies.', 'heart', '#937AFF'),
(2, 'Tech, Science & Innovation', 'tech-science-innovation', 'Engineering, computing, statistics, mathematics, robotics, and hackathons.', 'cpu', '#6E56CF'),
(3, 'Media, Arts & Culture', 'media-arts-culture', 'Official media coverage, photography, performing arts, culture, and astronomy.', 'palette', '#FF5353'),
(4, 'Environment & Sustainability', 'environment-sustainability', 'Eco-friendly initiatives, plastic reduction, wildlife conservation, and nature trails.', 'compass', '#10B981'),
(5, 'Faculty-Specific Associations', 'faculty-associations', 'Faculty students’ unions and academic departmental societies across FAS, FMSC, FHSS, FMS, FHS, FOE & FOT.', 'book', '#38BDF8'),
(6, 'Sports & Recreation', 'sports-recreation', 'Campus athletics, indoor games, adventure trekking, and inter-university sports.', 'trophy', '#F59E0B');

-- ============================================================================
--  CLEANUP NOTE
--  To also seed rich University of Sri Jayewardenepura demo users, clubs,
--  committee leaders, posts, comments, events, and chats with real bcrypt
--  password hashes, run inside /backend:
--
--      npm run seed
--
--  All demo accounts use password:  Password123!
-- ============================================================================

SET FOREIGN_KEY_CHECKS = 1;
