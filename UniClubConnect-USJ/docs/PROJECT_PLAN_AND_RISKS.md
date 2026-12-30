# Software Project Management Plan (SPMP) & Risk Register
**Course:** CSC 1051 — Full-Stack Fundamentals Laboratory  
**Institution:** Department of Computer Science, Faculty of Applied Sciences, University of Sri Jayewardenepura  
**Project Title:** UniTalent USJ — Club & Project Matching Platform (`unitalent-club-project-matching`)  
**Group Size:** 3 Members (Irindu Perera, Hashan Silva, Amiru Fernando)

---

## 1. Project Objectives
1. Identify and solve the real-world university problem of fragmented club/society discovery, manual recruitment spreadsheets, and disconnected fresher-senior mentorship at USJ.
2. Design and implement a responsive, user-friendly multi-page frontend using **HTML5, CSS3, Bootstrap 5, and Vanilla JavaScript (ES6+)** with client-side validation and interactive DOM features.
3. Build a secure, RESTful **Node.js + Express.js** backend supporting `GET`, `POST`, `PUT`, and `DELETE` endpoints, server-side input validation, JWT authentication, and Role-Based Access Control (RBAC).
4. Design and integrate a normalized **MySQL / MariaDB** relational database (`unitalent_db`, **20 InnoDB tables** managed via XAMPP/phpMyAdmin) with persistent storage, foreign keys, constraints, and ACID transactions, seeded with **18 official USJ clubs across 6 categories**, **6 skill-matched projects**, and **5 campus events**.
5. Deliver complete **CRUD (Create, Read, Update, Delete)** functionality across **5 main data entities** (Projects, Clubs, Events, Committee Members, Social Feed Posts).
6. Manage the project systematically using Agile sprints, GitHub Projects task tracking, Git feature branches, Pull Requests, and regular progress reviews.

---

## 2. Project Scope

### In-Scope
- 17 responsive web pages (Public discovery, Skill-Based Project Matching Hub, Auth, LinkedIn-style student profiles, Social feed & Q&A, Events with RSVP, Student Dashboard, Club Leader Command Center, Direct Chat, Notifications, Admin Governance Console).
- 3 distinct user roles with strict RBAC: **Student**, **Club Leader**, and **Administrator**.
- Complete Create, Read, Update, Delete UI & API workflows for **Projects**, **Clubs**, **Events**, **Committee Members**, and **Social Feed Posts**.
- Persistent MySQL database (`database/schema.sql`) with automated USJ demo seeding (`npm run seed`).
- Client-side & server-side input validation, XSS/SQLi protection, rate limiting, and optional cloud deployment.

### Out-of-Scope
- Native mobile applications (iOS/Android) — responsive mobile web browser support is delivered instead.
- Payment gateway / paid event ticketing integration.
- Video/voice calling (text-based direct mentorship messaging with 5-second live polling is implemented).

---

## 3. Software Development Process Model
We follow an **Iterative & Incremental Agile (Scrum-Lite) Process** divided into **3 weekly Sprints**, paired with **Git Feature-Branch Workflow** (full CSC 1062 comparison against Waterfall, V-Model, Incremental, and Iterative models plus SRS, MoSCoW, and UML Use Case/Sequence/ERD diagrams are documented in [SRS_AND_UML_DESIGN.md](./SRS_AND_UML_DESIGN.md)):
- **Sprint 1 (Foundation & Core Auth):** MySQL schema design, Express server setup, JWT/bcrypt authentication, Bootstrap 5 + Automark CSS design system, Login/Register pages.
- **Sprint 2 (Core Features & Full CRUD):** Clubs directory & detail, Events & RSVP, Talent directory & LinkedIn profiles, Club Leader Dashboard (Clubs/Events/Committee full CRUD), Social Feed full CRUD.
- **Sprint 3 (Governance, Testing & Deployment):** Direct Messaging, Notifications, Admin Console, Client-side validation, Light/Dark mode & CustomEvents, End-to-End testing, Cloud deployment, Final Report & Viva prep.

---

## 4. Task Management System & Individual Responsibilities
The team tracks all tasks on a **GitHub Projects Kanban Board** (`Backlog → To Do → In Progress → In Review (PR) → Done`), where every task corresponds to a **GitHub Issue** assigned to one member and closed via a reviewed **Pull Request**:

| Member | Role | Assigned Modules & Deliverables | Feature Branch Prefix |
| --- | --- | --- | --- |
| **Irindu Perera** | Project Lead & Frontend Core | Semantic HTML5 pages, Bootstrap 5 integration, Hero 5s Slider, Dynamic Greeting, Clubs Directory, Club Detail, Events & RSVP, `js/api.js` Fetch integration, Cloud Deployment | `feat/irindu-...` |
| **Hashan Silva** | Backend, Database & Security Lead | `database/schema.sql` (20 MySQL tables in `unitalent_db`), `db.js` pool, Express REST API (15 routers / 75 endpoints incl. `/api/projects`), bcrypt/JWT auth, RBAC middleware, Parameterized SQLi prevention, ACID transactions, `seedData.js` (18 official USJ clubs) | `feat/hashan-...` |
| **Amiru Fernando** | UI/UX, Dashboards & QA Lead | `css/styles.css` (Automark Dark/Light theme + Bootstrap overrides), `js/ui.js` (Validation, CustomEvents, Toasts), Student & Club Leader Dashboards (Full CRUD), Social Feed, Direct Chat, Admin Console, Testing & Report | `feat/amiru-...` |

---

## 5. Milestones & Deadlines

| Milestone | Target Date | Deliverable / Exit Criteria | Responsible |
| --- | --- | --- | --- |
| **M1: Topic Approval & Project Plan** | Dec 29, 2026 | Approved topic form, GitHub repo, Kanban board, SPMP | All Members |
| **M2: Database & Auth Complete** | Dec 31, 2026 | `schema.sql` imported in phpMyAdmin, working Register/Login/JWT | Hashan & Amiru |
| **M3: Public Discovery & Profiles** | Jan 03, 2027 | Home, Clubs, Club Detail, Talent Directory, LinkedIn Profile | Irindu & Amiru |
| **M4: Full 5-Entity CRUD & Chat** | Jan 07, 2027 | Projects, Clubs, Events, Committee, Posts full CRUD + Direct Chat + Admin | All Members |
| **M5: Testing & Cloud Deployment** | Jan 11, 2027 | All test cases passed, live deployed URL verified | Irindu & Hashan |
| **M6: Final Report & Viva Demo** | Jan 15, 2027 | Submitted README, Report, Slides, Live Demo rehearsal | All Members |

---

## 6. Risk Management & Mitigation Matrix

| Risk ID | Risk Description | Likelihood | Impact | Mitigation Strategy | Owner |
| --- | --- | --- | --- | --- | --- |
| **R1** | MySQL / MariaDB SQL syntax incompatibility between XAMPP MariaDB and MySQL 8.0 (e.g., `JSON_CONTAINS` or stored procedure `DELIMITER`) | Medium | High | Avoid `DELIMITER //` triggers and `JSON_CONTAINS`; use standard InnoDB DDL + `TEXT` JSON columns + transactional JS logic in Express. | Hashan |
| **R2** | Git merge conflicts or single-member commit history violating Section 5 rules | Medium | High | Enforce strict feature branches per member (`feat/<name>-...`), small daily commits, and mandatory Pull Request reviews before merging to `main`. | Irindu |
| **R3** | Security vulnerabilities (SQL Injection, XSS in DOM templates, unauthorized CRUD edits) | Medium | Critical | Use 100% `?` parameterized queries (`mysql2`), strict `UCC.escapeHtml()` on every DOM template, Helmet CSP (`script-src 'self'`), bcrypt, and RBAC (`authorizeRoles`, `canManageClub`). | Hashan & Amiru |
| **R4** | Bootstrap 5 styles conflicting with custom dark-violet theme | Low | Medium | Load Bootstrap 5 CDN CSS first and `css/styles.css` second (Overriding Bootstrap Styles pattern), with tested `.light-mode` and dark-mode overrides. | Amiru |
| **R5** | Free cloud hosting cold-start or database SSL connection error during live demo | Medium | Medium | Configure `DB_PORT` & `DB_SSL` in `db.js`, test live URL 24 hours before viva, and keep local XAMPP + Node.js running as instant backup. | Irindu & Hashan |

---

## 7. Regular Progress Reviews (Evidence Log Template)
Record brief notes from each group meeting (and attach screenshots of GitHub Issues / PRs / WhatsApp or Zoom check-ins in your Final Report):

| Review # | Date | Attendees | Completed Since Last Review | Blockers & Actions |
| --- | --- | --- | --- | --- |
| **PR-01** | Dec 30, 2026 | Irindu, Hashan, Amiru | Repo `unitalent-club-project-matching` created, MySQL 20-table schema verified in phpMyAdmin, Auth API + CSS tokens merged | Align JSON response keys between backend and `js/api.js` |
| **PR-02** | Jan 04, 2027 | Irindu, Hashan, Amiru | Home 5s USJ slider + Live Command Center, 18 official USJ Clubs (Faculty & Social filters), Project Matching Hub, Student Profiles, and Join Request transactions merged | Add Edit/Update modals for Projects, Clubs, Events, and Feed Posts |
| **PR-03** | Jan 09, 2027 | Irindu, Hashan, Amiru | All 5 CRUD entities complete, Bootstrap 5 + Dark/Light Mode + Client-side validation tested | Deploy to Render + Aiven MySQL and verify live URL |
| **PR-04** | Jan 13, 2027 | Irindu, Hashan, Amiru | End-to-end test matrix passed, Final Report drafted, Viva demo rehearsed | Final check of GitHub Insights contributors graph |
