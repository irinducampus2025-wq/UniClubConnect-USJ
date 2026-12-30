# Final Project Report — UniTalent USJ (`unitalent-club-project-matching`)
**Module:** CSC 1051 — Full-Stack Fundamentals Laboratory (60% Final Assessment)  
**Department:** Department of Computer Science, Faculty of Applied Sciences, University of Sri Jayewardenepura  
**Project Title:** UniTalent USJ — Club & Project Matching Platform  
**Group Members:**
1. Irindu Perera — Frontend Architecture, Discovery, Events & Deployment
2. Hashan Silva — MySQL Database Design, Node.js Express REST API & Security
3. Amiru Fernando — UI/UX Design System, Dashboards, Full CRUD, Chat & QA Testing

---

## 1. Problem Identification & Proposed Solution

### 1.1 Real-World Problem
At the University of Sri Jayewardenepura, hundreds of students across faculties struggle to discover active clubs and societies, understand which skills societies need, or find senior mentors for guidance. Simultaneously, club committees rely on scattered Google Forms, WhatsApp broadcasts, and disconnected spreadsheets to track join requests, committee rosters, member counts, and event RSVPs.

### 1.2 Proposed Web-Based Solution
**UniTalent USJ** (`unitalent-club-project-matching`) is a full-stack university club & project matching platform that solves these challenges through:
- **Official USJ Societies Directory (`clubs.html`):** Catalogs **18 official University of Sri Jayewardenepura societies across 6 categories** (*Leadership & Community Service*, *Tech, Science & Innovation*, *Media, Arts & Culture*, *Environment & Sustainability*, *Faculty-Specific Associations*, and *Sports & Recreation*) with real-time `Ctrl + K` search, **Faculty filtering (`FAS`, `FMSC`, `FOE`, `FOT`, `FHSS`, `FMS`, `All Faculties`)**, **Join Form / WhatsApp / Instagram / LinkedIn channel filters**, sorting, and bookmarks.
- **Skill-Based Project Matching (`projects.html`):** Calculates live Skill Match % between each student's profile skills and open USJ projects, with 1-click transactional team joining and full project CRUD.
- **Interactive Live Command Center (`index.html`):** Displays real-time MySQL KPIs alongside interactive tabs for Project Matcher, Official USJ Societies, and Campus Events directly on the homepage.
- **Comprehensive Student Profiles** automatically displaying joined clubs, roles, skills, faculty, and public posts.
- **Two-Way Recruitment & Mentorship:** Students apply to clubs or message seniors directly; Club Leaders search categorized talent pools and send targeted join invitations.
- **Club Leader Command Center & Admin Governance:** Complete CRUD management of Projects, Clubs, Events, Committee Rosters, and Social Feed Posts backed by persistent MySQL storage and ACID transactions.

> **CSC 1062 Software Engineering & UML Companion Document:** See [SRS_AND_UML_DESIGN.md](./SRS_AND_UML_DESIGN.md) for the complete Feasibility Study, Process Model Comparison (Waterfall vs. Incremental vs. Iterative vs. Agile vs. V-Model), Requirements Elicitation Techniques, User vs. System Requirements, Quantitative Non-Functional Requirements, MoSCoW Prioritization Matrix, UML Use Case Diagram (with `<<include>>`, `<<extend>>` & Actor Generalization), Structured Use Case Scenarios, Sequence Diagram, and Relational ERD.

---

## 2. System Architecture (Client-Server Model)

```
┌──────────────────────────────────────────────────────────────────────┐
│                   CLIENT (Browser — Presentation)                    │
│  HTML5 (17 Semantic Pages) + Bootstrap 5.3 + CSS3 (Dark/Light Mode)  │
│  Vanilla JS (ES6+): DOM Manipulation, CustomEvents, Form Validation, │
│  Native fetch() HTTP Client (JSON + HttpOnly JWT Cookie / Bearer)    │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ HTTP Requests (GET, POST, PUT, DELETE)
                                │ HTTP Responses (JSON + 200/201/400/401/403/404/500)
┌───────────────────────────────▼──────────────────────────────────────┐
│               SERVER (Node.js + Express.js — Backend)                │
│  1. API Layer: 15 Modular Express Routers (/api/projects, /api/clubs)│
│  2. Business Logic Layer: Helmet CSP, CORS, XSS-Clean, Rate Limiter, │
│     express-validator, bcryptjs, JWT Auth, RBAC (Student/Leader/Adm) │
│  3. Storage Layer: mysql2 Promise Connection Pool (db.js) + ACID Tx  │
└───────────────────────────────┬──────────────────────────────────────┘
                                │ Parameterized SQL (? placeholders)
┌───────────────────────────────▼──────────────────────────────────────┐
│           DATABASE (MySQL / MariaDB — Persistent Storage)            │
│  20 Normalized InnoDB Tables (`unitalent_db` — PKs, FKs, Indexes)    │
│  Managed via XAMPP / phpMyAdmin (database/schema.sql)                │
└──────────────────────────────────────────────────────────────────────┘
```

### Why Node.js (Express) + MySQL Instead of PHP?
- Uses **JavaScript across both Frontend and Backend** (single language across the full stack).
- Non-blocking asynchronous I/O (`async`/`await` with `mysql2` `pool.promise()`) handles concurrent API requests and live chat polling efficiently.
- Clean RESTful JSON API architecture with structured middleware (Helmet, CORS, Rate Limiting, JWT, RBAC) while still utilizing **XAMPP + phpMyAdmin** for MySQL database management.

---

## 3. Database Design (MySQL — 20 InnoDB Tables)

The relational database `unitalent_db` is defined in `database/schema.sql` using `utf8mb4` encoding, `InnoDB` engine (for Foreign Keys & ACID transactions), `AUTO_INCREMENT` Primary Keys, `UNIQUE` constraints, `NOT NULL` constraints, `ENUM` validation, and performance indexes:

| # | Table Name | Primary Key | Key Foreign Keys / Relationships | Purpose |
| --- | --- | --- | --- | --- |
| 1 | `users` | `id` | — (`UNIQUE(email)`) | Students, Club Leaders, Admins (`password_hash` via bcrypt) |
| 2 | `categories` | `id` | — (`UNIQUE(slug)`) | 6 official USJ society categories |
| 3 | `clubs` | `id` | `category_id → categories`, `leader_id → users` | 18 official USJ clubs (faculty, join form, WhatsApp/IG/LinkedIn, approval, `member_count`) |
| 4 | `memberships` | `id` | `user_id → users`, `club_id → clubs` (`UNIQUE`) | Many-to-many active club memberships |
| 5 | `committee_members` | `id` | `club_id → clubs`, `user_id → users` | Editable leadership roster (President, Secretary, Leads) |
| 6 | `join_requests` | `id` | `user_id → users`, `club_id → clubs`, `reviewed_by → users` | Student club applications (`pending`/`approved`/`rejected`) |
| 7 | `invitations` | `id` | `club_id → clubs`, `invited_user_id → users`, `invited_by → users` | Club-to-student recruitment invitations |
| 8 | `posts` | `id` | `user_id → users`, `club_id → clubs` | Social feed, announcements, mentorship Q&A, club ideas |
| 9 | `comments` | `id` | `post_id → posts`, `user_id → users`, `parent_comment_id → comments` | Nested discussion replies |
| 10 | `likes` | `id` | `user_id → users`, `post_id → posts` (`UNIQUE`) | Post likes synchronized atomically |
| 11 | `follows` | `id` | `follower_id → users`, `following_id → users` (`UNIQUE`) | Peer-to-peer student networking graph |
| 12 | `messages` | `id` | `sender_id → users`, `receiver_id → users`, `club_id → clubs` | Direct mentorship & club inquiry chat |
| 13 | `events` | `id` | `club_id → clubs`, `created_by → users` | Club workshops, hackathons, meetups (`rsvp_count`, `capacity`) |
| 14 | `event_rsvps` | `id` | `event_id → events`, `user_id → users` (`UNIQUE`) | Student event seat reservations |
| 15 | `club_reviews` | `id` | `club_id → clubs`, `user_id → users` | Student ratings, feedback & club improvement ideas |
| 16 | `saved_clubs` | `id` | `user_id → users`, `club_id → clubs` (`UNIQUE`) | Student bookmarked clubs |
| 17 | `notifications` | `id` | `recipient_id → users`, `actor_id → users` | In-app alerts for invites, approvals & messages |
| 18 | `contact_messages` | `id` | — | Persistent public contact form inquiries reviewed by Admin |
| 19 | `projects` | `id` | `owner_id → users`, `club_id → clubs` | Student & club projects with `required_skills`, `team_size`, `status` |
| 20 | `project_members` | `id` | `project_id → projects`, `user_id → users` (`UNIQUE`) | Many-to-many matched teammates per project |

---

## 4. Complete CRUD Implementation Matrix (5 Core Entities)

Exceeding the guideline minimum of 2 full-CRUD entities, UniTalent USJ implements complete **Create, Read, Update, Delete** workflows across **5 main entities** in both the REST API and Frontend UI:

| Entity | Create (`POST`) | Read (`GET`) | Update (`PUT`) | Delete (`DELETE`) | Frontend UI Page |
| --- | --- | --- | --- | --- | --- |
| **1. Projects** | `POST /api/projects` | `GET /api/projects` (with `% Match`) | `PUT /api/projects/:id` | `DELETE /api/projects/:id` | `projects.html` |
| **2. Clubs** | `POST /api/clubs` | `GET /api/clubs`, `GET /api/clubs/:id` | `PUT /api/clubs/:id` | `DELETE /api/clubs/:id` | `clubs.html`, `club-detail.html`, `club-dashboard.html`, `admin.html` |
| **3. Events** | `POST /api/events` | `GET /api/events` | `PUT /api/events/:id` | `DELETE /api/events/:id` | `events.html`, `club-dashboard.html` |
| **4. Committee Members** | `POST /api/committee/club/:id` | `GET /api/committee/club/:id` | `PUT /api/committee/:id` | `DELETE /api/committee/:id` | `club-detail.html`, `club-dashboard.html` |
| **5. Social Feed Posts** | `POST /api/posts` | `GET /api/posts` | `PUT /api/posts/:id` | `DELETE /api/posts/:id` | `feed.html` |

---

## 5. Frontend, Security & Lecture Coverage

- **HTML5 & Bootstrap 5:** 17 semantic HTML5 pages using Bootstrap 5.3.3 CDN overridden cleanly by external `frontend/css/styles.css`.
- **Interactive Vanilla JavaScript:** Dynamic time-of-day greeting (`new Date()`), Light/Dark mode toggle persisted in `localStorage`, JavaScript `CustomEvent` (`ucc:theme-changed`, `ucc:auth-changed`), DOM manipulation (`getElementById`, `querySelector`, `querySelectorAll`, `createElement`, `addEventListener`), 5-second USJ Hero Photo Slider, Live Interactive Command Center on `index.html`, Privacy/Terms modal, and HTML5 `<canvas>` particle animation.
- **Validation & Error Handling:** Reusable client-side JS validator (`UCC.validateForm`) with inline `.am-field-error` & `.is-invalid` feedback, backed by `express-validator` server-side validation and HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`).
- **Security Controls:** `bcryptjs` password hashing, signed JWT (`HttpOnly` cookie + Bearer), RBAC (`student` / `club_leader` / `admin`), 100% parameterized SQL queries (`?`), Helmet CSP, CORS whitelist, `xss-clean`, `UCC.escapeHtml()`, `express-rate-limit`, and MySQL ACID transactions.

---

## 6. Testing & Verification Results

| Test ID | Feature Tested | Input / Action | Expected Result | Status |
| --- | --- | --- | --- | --- |
| **TC-01** | Client-Side Validation | Submit Register form with weak password (`abc`) or bad email | Inline red validation errors appear; API request blocked | PASS |
| **TC-02** | Authentication & RBAC | Login as Student and open `admin.html` | Redirected away; `GET /api/admin/dashboard` returns `403 Forbidden` | PASS |
| **TC-03** | Clubs Full CRUD | Create club → View in directory → Edit tagline → Delete club | All 4 HTTP methods succeed (`201`/`200`) and persist in MySQL | PASS |
| **TC-04** | Events Full CRUD + RSVP | Create event → Edit capacity → Student RSVPs → Delete event | `rsvp_count` increments atomically; changes survive server restart | PASS |
| **TC-05** | Committee Full CRUD | Add Secretary → Edit role to VP → Delete entry | Table updates live and reflects on `club-detail.html` | PASS |
| **TC-06** | Posts Full CRUD + Comments | Publish Q&A post → Edit content → Like → Add/Delete comment → Delete post | All changes persist in MySQL | PASS |
| **TC-07** | Search, Filter & Sort | Filter Clubs by category + Open Only + Sort A–Z; Filter Events by Hybrid mode | Matching records rendered accurately | PASS |
| **TC-08** | SQL Injection Test | Call `GET /api/clubs/1 OR 1=1` | Returns `400 Invalid club ID`; parameterized SQL blocks injection | PASS |
| **TC-09** | Theme Toggle & Greeting | Click Sun/Moon toggle in Navbar and reload page | Light/Dark mode persists in `localStorage`; greeting matches clock hour | PASS |
| **TC-10** | Contact Inquiry Persistence | Submit inquiry on `about.html` → Login as Admin on `admin.html` | Saved in `contact_messages` and visible in Admin Inquiries table | PASS |
| **TC-11** | Project Matching & Full CRUD | View live `% Match` → Post project → Edit skills → Join/Leave team → Delete project | Match scores computed dynamically; Join/Leave atomic; CRUD persists in MySQL | PASS |
| **TC-12** | Multi-Faceted USJ Clubs Filter | Filter 18 official USJ clubs by Category + Faculty (`FAS`) + Channel (`Join Form` / `WhatsApp`) | Matching societies rendered with authentic USJ covers & live channel links | PASS |

---

## 7. Free Cloud Deployment Guide (Render + Managed MySQL)

Because Express in `backend/src/server.js` serves BOTH `/api/*` and the entire `frontend/` HTML/CSS/JS app from one port (`process.env.PORT`), you only need **one** web service + **one** MySQL database:

1. **Provision a Free Cloud MySQL Database** (e.g., **Aiven for MySQL Free Tier**, **TiDB Cloud**, or **Clever Cloud**):
   - Copy the Host (`DB_HOST`), Port (`DB_PORT`), Username (`DB_USER`), Password (`DB_PASSWORD`), and Database Name (`DB_NAME`).
   - Import `database/schema.sql` into that cloud MySQL instance (via MySQL Workbench, phpMyAdmin, or CLI: `mysql -h <HOST> -P <PORT> -u <USER> -p <DB_NAME> < database/schema.sql`).
2. **Deploy Node.js App on Render.com (Free Web Service):**
   - Push your GitHub repository.
   - In Render → **New Web Service** → connect your GitHub repo.
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment Variables:**
     - `NODE_ENV=production`
     - `DB_HOST=<cloud-mysql-host>`
     - `DB_PORT=<cloud-mysql-port>`
     - `DB_USER=<cloud-mysql-user>`
     - `DB_PASSWORD=<cloud-mysql-password>`
     - `DB_NAME=unitalent_db`
     - `DB_SSL=true`
     - `JWT_SECRET=<generate-64-char-random-hex>`
     - `CLIENT_URL=https://<your-render-app>.onrender.com`
3. **Seed Demo Accounts (One-Time):** Run `node src/utils/seedData.js` in Render Shell (or locally pointing `.env` to the cloud DB).
4. **Post-Deployment Verification:** Visit `https://<your-render-app>.onrender.com/api/health` → confirm `{"status":"ok","database":"connected"}`, then test Login, CRUD, and Persistence live on the deployed URL!

---

## 8. Conclusion & Future Enhancements
UniTalent USJ (`unitalent-club-project-matching`) demonstrates a complete, secure, full-stack client-server web application meeting all CSC 1051 learning outcomes. Future upgrades can include WebSocket real-time chat push notifications, university SSO (`@sjp.ac.lk` OAuth), automated email notifications via Nodemailer, and PDF attendance certificates for club events.
