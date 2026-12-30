# UniTalent USJ — Club & Project Matching Platform (`unitalent-club-project-matching`)

> **University of Sri Jayewardenepura | CSC 1051 – Full-Stack Fundamentals Laboratory Final Group Project (60%)**
>
> **GitHub Repository:** `unitalent-club-project-matching`  
> **Team:** Irindu Perera • Hashan Silva • Amiru Fernando

A modern, responsive full-stack web application matching university student talent with campus clubs, real-world cross-faculty projects, events, recruitment, and LinkedIn-style mentorship networking — built with **HTML5, CSS3, Bootstrap 5, Vanilla JavaScript, Node.js (Express), and MySQL (XAMPP / phpMyAdmin)**.

---

## Tech Stack (100% Aligned with CSC 1051 Syllabus)

- **Frontend:** **HTML5**, **CSS3**, **Bootstrap 5.3** (overridden cleanly by custom Dark & Light themes), and **Vanilla JavaScript (ES6+)** — native `fetch()` API client, client-side form validation, DOM manipulation, JavaScript `CustomEvent`s, Dynamic Time-of-Day Greeting, Light/Dark Mode toggle, 5-second Hero USJ Photo Slider, Live Interactive Command Center on the homepage, and HTML5 `<canvas>` particle animation.
- **Backend:** **Node.js**, **Express.js** (15 modular REST routers, 75 endpoints), `mysql2` (`pool.promise()`), `bcryptjs`, `jsonwebtoken` (JWT), `helmet` (CSP), `cors`, `xss-clean`, `express-rate-limit`, `express-validator`, `cookie-parser`, `morgan`.
- **Database:** **MySQL / MariaDB (`unitalent_db`)** — **20 normalized InnoDB tables** with Primary Keys, Foreign Keys, constraints, indexes, and ACID transactions (managed via **XAMPP / phpMyAdmin**), seeded with **18 official USJ clubs & societies across 6 categories**, **6 skill-matched projects**, and **5 campus events**.

---

## Complete CRUD Operations (5 Main Entities)

| Entity | Create (`POST`) | Read (`GET`) | Update (`PUT`) | Delete (`DELETE`) | Pages |
| --- | --- | --- | --- | --- | --- |
| **Projects** | Post Campus Project | Skill-Matched Directory (`% Match`) | Edit Project Modal | Delete Project (+ Join/Leave Team) | `projects.html` |
| **Clubs** | Launch Club | Directory + Details | Edit Club Modal | Delete/Archive Club | `clubs.html`, `club-detail.html`, `club-dashboard.html`, `admin.html` |
| **Events** | Publish Event | Calendar + Filter/Sort | Edit Event Modal | Delete Event | `events.html`, `club-dashboard.html` |
| **Committee Members** | Add Leader | Roster Table + Profile | Edit Leader Modal | Remove Leader | `club-detail.html`, `club-dashboard.html` |
| **Social Feed Posts** | Publish Post/Q&A | Filtered Campus Feed | Edit Post Modal | Delete Post (+ Comments) | `feed.html` |

---

## Project Structure

```
unitalent-club-project-matching/
├── database/
│   └── schema.sql              # 20-table MySQL / MariaDB schema (`unitalent_db`, phpMyAdmin ready)
├── backend/
│   ├── src/
│   │   ├── config/db.js        # MySQL2 Promise connection pool (local XAMPP & Cloud SSL ready)
│   │   ├── middleware/         # JWT + RBAC auth, Multer upload, Global error handler
│   │   ├── routes/             # 15 Express REST API routers (incl. /api/projects matching)
│   │   ├── utils/              # Helpers, visibility rules, USJ demo data seeder
│   │   └── server.js           # Express API + static HTML/CSS/JS frontend server
│   └── package.json
├── frontend/
│   ├── index.html              # Home (Dynamic Greeting, 5s USJ Photo Slider, Live Stats, Interactive Command Center, CTA)
│   ├── clubs.html              # Official USJ Clubs Directory (18 Societies, 6 Categories, Faculty & Join Form/Social Filters, Ctrl+K)
│   ├── projects.html           # Project Matching Hub (Live Skill Match %, Filters, Full CRUD, Join Team)
│   ├── club-detail.html        # Club Details (Overview, Committee, Members, Events, Ideas & Reviews)
│   ├── students.html           # Talent & Mentors Directory + Leader Recruitment Invite Modal
│   ├── profile.html            # LinkedIn-Style Student Profile + Validated Edit Modal
│   ├── feed.html               # Social Feed & Mentorship Q&A (Full Post CRUD + Comments + Likes)
│   ├── events.html             # Events Calendar (Search, Mode Filter, Sort, Live Transactional RSVP)
│   ├── about.html              # Platform Architecture, Team & Validated Contact Inquiry Form
│   ├── faq.html                # Interactive FAQ Accordion
│   ├── login.html              # Sign In + Validation + 1-Click Demo Account Chips
│   ├── register.html           # Account Registration + Validation + .cir-checks Skill Picker
│   ├── dashboard.html          # Student Dashboard (Invites, Clubs, Applications, Saved)
│   ├── club-dashboard.html     # Club Leader Command Center (Clubs/Events/Committee CRUD + Requests)
│   ├── messages.html           # Direct Mentorship & Club Messaging Inbox (5s Live Polling)
│   ├── notifications.html      # In-App Notifications Center
│   ├── admin.html              # Admin Console (Clubs Approve/Feature/Delete, User Roles, Inquiries)
│   ├── css/styles.css          # Automark Dark + Light Mode CSS3 & Bootstrap 5 Overrides
│   ├── js/                     # Modular Vanilla JS (api.js, ui.js, auth.js + per-page controllers)
│   └── images/                 # Official UniTalent brand logo, authentic USJ campus & 18 club photos
└── docs/
    ├── SRS_AND_UML_DESIGN.md           # CSC 1062 Process Model Justification, SRS, MoSCoW, UML Use Case/Sequence/ERD
    ├── PROJECT_PLAN_AND_RISKS.md       # SPM Plan, Scope, WBS, Milestones, Risk Register, Review Log
    ├── FINAL_PROJECT_REPORT.md         # Full CSC 1051 Report + Test Cases + Cloud Deployment Guide
    ├── VIVA_AND_DEMO_SCRIPT.md         # 10-Min Live Demo Runbook & Top 16 CSC 1051 + CSC 1062 Viva Q&A
    ├── SECURITY_AND_ARCHITECTURE.md    # Security & Client-Server Architecture Guide
    └── PROJECT_TIMELINE_AND_ROLES.md   # Day-by-Day GitHub Branch/PR Push Schedule
```

---

## Quick Setup Guide (XAMPP + phpMyAdmin + Node.js)

### Step 1: Import the MySQL Database via phpMyAdmin
1. Open **XAMPP Control Panel** and start **Apache** and **MySQL**.
2. Open `http://localhost/phpmyadmin` in your browser.
3. Click **Import**, choose `database/schema.sql`, and click **Go**.

### Step 2: Start the Node.js Backend (+ Frontend!)
```bash
cd backend
npm install
npm run seed      # Loads USJ students, clubs, projects, committee, events, posts & chats!
npm run dev       # Starts Express API & serves Frontend at http://localhost:5050
```

### Step 3: Open in Browser
- Visit `http://localhost:5050` (or the `PORT` configured in `backend/.env` — Express serves `frontend/index.html` and `/api/*` together).
- Or open `frontend/index.html` via **VS Code Live Server** (`:5500`) — `frontend/js/api.js` connects to the Express backend automatically!
- Health Check: `http://localhost:5050/api/health`

---

## Demo Accounts (Created by `npm run seed`)

**Password for ALL demo accounts:** `Password123!`

| Role | Email | Dashboard / Notes |
| --- | --- | --- |
| Student | `irindu@sjp.ac.lk` | `dashboard.html` — Pending Robotics Lab invite & chats |
| Student (Mentor) | `hashan@sjp.ac.lk` | Marked as Mentor Available |
| Student | `amiru@sjp.ac.lk` | Member of Computing Society & Media Circle |
| Club Leader | `kavindi@sjp.ac.lk` | `club-dashboard.html` — Computing Society (Full CRUD + pending request) |
| Club Leader | `tharindu@sjp.ac.lk` | `club-dashboard.html` — Robotics & Innovation Lab |
| Admin | `admin@sjp.ac.lk` | `admin.html` — Full governance, user roles & contact inquiries |

---

## Cloud Deployment (Render + Cloud MySQL)
See **Section 7** of [FINAL_PROJECT_REPORT.md](./docs/FINAL_PROJECT_REPORT.md) for the complete step-by-step free cloud deployment guide using **Render** + **Aiven / TiDB Cloud MySQL**.
