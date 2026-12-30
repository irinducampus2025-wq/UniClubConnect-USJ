# Day-by-Day GitHub Timeline (`unitalent-club-project-matching`) & 3-Member Task Division (Dec 29, 2026 – Jan 15, 2027)

CSC 1051 requires **individual GitHub accounts**, **feature branches**, **meaningful commits**, **Pull Requests**, and **assigned Issues** — never a single final commit!

## Team Responsibilities

| Member | Primary Ownership | Feature Branch Prefix |
| --- | --- | --- |
| **Irindu Perera** | Project Lead, HTML/CSS/JS Home/Slider/Animations, Club Discovery, Club Detail & Fetch API Integration | `feat/irindu-...` |
| **Hashan Silva** | MySQL phpMyAdmin Schema, Seed Data, Node.js Express API, Auth/JWT/bcrypt, RBAC Security & ACID Transactions | `feat/hashan-...` |
| **Amiru Fernando** | Automark Dark-Violet CSS Theme, Uiverse.io Primitives, Student/Club Dashboards, LinkedIn Profiles, Social Feed & Chat UI | `feat/amiru-...` |

---

## Day-by-Day Push Schedule

| Date | Irindu (Frontend Core & Flow) | Hashan (Backend, DB & Security) | Amiru (UI/UX, Social & Dashboards) |
| --- | --- | --- | --- |
| **Dec 29** | Create shared GitHub repo, `.gitignore`, project board & Issues | Upload `database/schema.sql` (phpMyAdmin ready) & `backend/src/config/db.js` | Upload Automark color tokens & `frontend/css/styles.css` with `.cir-btn`, `.cir-tabs`, `.cir-search`, `.cir-checks` |
| **Dec 30** | Build `frontend/js/api.js` (`fetch` client + `escapeHtml`) & `frontend/js/auth.js` | Build `utils/helpers.js` + `middleware/auth.js` (JWT + HttpOnly cookies) | Build `frontend/js/ui.js` (SVG icons, toasts, scroll reveal, SporeCanvas, shared Navbar/Footer) |
| **Dec 31** | Build 5s Hero Photo Slider in `index.html` & `js/home.js` | Implement `routes/auth.js` (bcrypt, register/login/logout, validation) | Build `login.html`, `register.html` & `js/auth-pages.js` (with `.cir-checks` skill selector) |
| **Jan 01** | Add scroll-driven 3D showcase, hover-lift cards, 3 Steps & CTA to `index.html` | Implement `routes/users.js` (categorized student directory + LinkedIn profile API) | Build `about.html` (`js/about.js` contact form) & `faq.html` (`js/faq.js` accordion) |
| **Jan 02** | Build `clubs.html` & `js/clubs.js` (category filter, `.cir-search`, bookmarks) | Implement `routes/clubs.js` (CRUD, reviews/ideas, bookmarks, join requests) | Build `students.html` & `js/students.js` (talent pool, filter pills & invite modal) |
| **Jan 03** | Build `club-detail.html` & `js/club-detail.js` (overview, committee, members, events, ideas) | Implement `routes/memberships.js` (ACID transactions for approve/reject/accept) | Build `profile.html` & `js/profile.js` (LinkedIn-style clubs joined, edit modal, follow/message) |
| **Jan 04** | PR #1 review & merge Home/Clubs flow into `main` | Implement `routes/committee.js` (full CRUD for leaders & committee) | Build `feed.html` & `js/feed.js` (posts, Q&A filter, likes, comments) |
| **Jan 05** | Build `projects.html` & `js/projects.js` (Skill Match % + Full Project CRUD) & `events.html` | Implement `routes/projects.js` & `routes/events.js` (CRUD + transactional Join/RSVP) | Build `dashboard.html` & `js/dashboard.js` (student dashboard: invites, requests, saved clubs) |
| **Jan 06** | Integrate `club-detail.html` Contact button -> `messages.html?to=...` | Implement `routes/messages.js` (direct chat threads & unread counts) | Build `club-dashboard.html` & `js/club-dashboard.js` (requests, committee CRUD, events CRUD, create club) |
| **Jan 07** | PR #2 review & merge Events/Detail integration | Implement `routes/admin.js`, `routes/contact.js`, `server.js` static + security middleware | Build `messages.html` (`js/messages.js` 5s polling chat UI) & `notifications.html` |
| **Jan 08** | Wire live stats & featured clubs on `index.html` | Write `utils/seedData.js` (USJ students, clubs, committee, events, chats) | Build `admin.html` & `js/admin.js` (approve/feature clubs, user governance) |
| **Jan 09** | Cross-browser & responsive mobile testing | Security audit: SQLi check, XSS check, RBAC check, rate limiter test | Polish hover states, spacing, empty states & loading spinners |
| **Jan 10** | Full end-to-end test: Student flow (join, RSVP, chat, post) | Full end-to-end test: Club Leader flow (approve, invite, committee CRUD) | Full end-to-end test: Admin flow & edge cases |
| **Jan 11** | Capture screenshots & GIFs for README / report | Verify fresh XAMPP phpMyAdmin import from zero + `npm run seed` | Update `README.md` and `docs/` with final screenshots |
| **Jan 12** | Draft Final Report — Problem Statement & HTML/CSS/JS Frontend section | Draft Final Report — ERD, Schema & Security section | Draft Final Report — UI/UX, Testing & User Manual section |
| **Jan 13** | Rehearse live demo & viva Q&A (Vanilla JS fetch, slider, DOM XSS escaping) | Rehearse live demo & viva Q&A (bcrypt, JWT, SQLi, ACID transactions) | Rehearse live demo & viva Q&A (dashboards, LinkedIn profile, chat) |
| **Jan 14** | Final bugfix PRs, tag release `v1.0.0`, merge all branches cleanly | Confirm no `.env` or `node_modules` committed to GitHub | Final visual QA check across desktop & mobile |
| **Jan 15** | **Final GitHub verification, submission & viva readiness!** | Verify `/api/health` + demo accounts work cleanly | Export final slides & presentation deck |
