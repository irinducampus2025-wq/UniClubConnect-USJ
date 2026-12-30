# Software Requirements Specification (SRS), Process Design & UML Models
**Modules Covered:** CSC 1051 (Full-Stack Fundamentals Laboratory) & CSC 1062 (Software Project Management & Process Design)  
**Institution:** Department of Computer Science, Faculty of Applied Sciences, University of Sri Jayewardenepura  
**Project Title:** UniTalent USJ — Club & Project Matching Platform (`unitalent-club-project-matching`)  
**Group Members:** Irindu Perera • Hashan Silva • Amiru Fernando

---

## 1. Software Engineering Classification & Feasibility (CSC 1062 — Unit 1)

### 1.1 Product & Application Classification
- **Software Product Type:** **Customized (Bespoke) Software Product** — engineered specifically to solve student talent-to-club and cross-faculty project matching workflows at the University of Sri Jayewardenepura (USJ), where stakeholder requirements (USJ faculties, official societies, student committee roles) govern the specification.
- **Software Application Category:** **Interactive Transaction-Based Web Application** — executes on a Node.js + Express backend with persistent MySQL storage and serves concurrent multi-role browser clients over HTTP/JSON.

### 1.2 Good Software Characteristics & General SE Issues Addressed

| Attribute / Issue | How UniTalent USJ Addresses It |
| --- | --- |
| **Maintainability** | Clean separation across 17 semantic HTML5 pages, modular Vanilla JS (`api.js`, `ui.js`, `auth.js`, per-page controllers), 15 Express REST routers, and normalized MySQL schema (`database/schema.sql`). |
| **Dependability & Security** | Defense-in-depth: `bcryptjs` password hashing, signed JWT in `HttpOnly` cookies, RBAC (`student`, `club_leader`, `admin`), 100% parameterized SQL queries (`?`), Helmet CSP, `xss-clean`, `UCC.escapeHtml()`, rate limiting, and MySQL ACID transactions. |
| **Efficiency** | `mysql2` connection pooling (`connectionLimit: 10`), composite & lookup indexes (`idx_clubs_faculty`, `idx_clubs_category`, `idx_messages_pair`), and lightweight zero-bundler Vanilla JS assets. |
| **Acceptability & Usability** | Responsive Bootstrap 5.3 + custom Dark/Light Mode theme, `Ctrl+K` quick search, Faculty & Social Channel filters, dynamic time-of-day greeting, inline form validation, and instant toast notifications. |
| **Heterogeneity** | Runs consistently across Windows, macOS, Linux, iOS, and Android browsers, and connects seamlessly to both local XAMPP/MariaDB and SSL-enabled cloud MySQL databases. |
| **Business & Social Change** | Iterative architecture enabled rapid expansion from 6 demo clubs to **18 official USJ societies across 6 categories**, adding Faculty & Join Form/Social filters and a live Interactive Command Center without breaking existing APIs. |

### 1.3 Feasibility Study (Go / No-Go Assessment)

| Feasibility Dimension | Assessment | Verdict |
| --- | --- | --- |
| **Technical Feasibility** | Team has proven proficiency in HTML5, CSS3, Bootstrap 5, Vanilla JS, Node.js/Express, MySQL (XAMPP/phpMyAdmin), and Git/GitHub. Zero paid dependencies required. | **Feasible** |
| **Operational Feasibility** | Directly solves daily USJ student discovery and club committee recruitment friction with familiar web patterns (cards, search, join forms, direct chat). | **Feasible** |
| **Economic Feasibility** | 100% open-source stack (Node.js, Express, Bootstrap 5, MySQL/MariaDB, GitHub) with free cloud deployment tier (Render + Aiven/TiDB Cloud MySQL). Cost = \$0. | **Feasible** |
| **Schedule Feasibility** | 3-sprint Iterative Agile plan across 3 weeks with clear 3-member module ownership fits the CSC 1051 submission timeline. | **Feasible** |
| **Final Decision** | All feasibility criteria satisfied with manageable technical risks. | **GO** |

### 1.4 Software Engineering Ethics Applied
- **Confidentiality:** Student passwords are salted and hashed (`bcryptjs`); private direct messages are accessible strictly to sender and receiver; `.env` secrets are excluded via `.gitignore`.
- **Competence:** All core application logic (matching algorithm, CRUD endpoints, RBAC, validation, DOM rendering) is implemented and understood by group members.
- **Intellectual Property Rights:** Open-source libraries (Bootstrap 5, Express, `mysql2`, `bcryptjs`, `helmet`) are used under MIT/Apache licenses with authentic USJ campus/society photography.
- **Computer Misuse Prevention:** Strict RBAC prevents privilege escalation (self-registration blocks `admin` role); rate limiting blocks brute-force login attempts; parameterized queries prevent SQL injection.

### 1.5 Fundamental SE Process Activities & Process Description

| Process Activity | Tangible Products (Outputs) | Responsible Roles | Pre-Conditions | Post-Conditions |
| --- | --- | --- | --- | --- |
| **1. Software Specification** | Approved Topic, SPMP, SRS, MoSCoW Table, Use Case Models | Project Lead & All Members | Real-world USJ problem identified | Requirements reviewed & signed off by team/lecturer |
| **2. Design & Implementation** | 20-table MySQL ERD/Schema, 15 Express Routers, 17 HTML/CSS/JS Pages | Backend/DB Lead, Frontend Lead, UI/UX Lead | SRS & architecture approved | Feature branches implemented & merged via Pull Requests |
| **3. Software Validation** | Test Matrix (`TC-01`–`TC-12`), Security Audit, Browser & Live API Verification | QA Lead & All Members | Integrated build running against `unitalent_db` | Zero console/API errors; all functional & NFR metrics pass |
| **4. Software Evolution** | Post-feedback upgrades (18 USJ clubs, Faculty/Social filters, Live Command Center) | All Members | User/review feedback collected | Updated release verified & documentation synchronized |

---

## 2. Software Process Model Comparison & Justification (CSC 1062 — Lecture 2)

### 2.1 Process Model Comparison

| Process Model | Nature | Flexibility | Customer Involvement | Risk Handling | Best For | Fit for UniTalent USJ? |
| --- | --- | --- | --- | --- | --- | --- |
| **Waterfall** | Linear sequential | Low | Low (only start/end) | Poor | Fixed, unchanging requirements | Too rigid; UI/directory needs evolved during testing |
| **V-Model** | Verification ↔ Validation | Low | Low | Medium | Safety-critical / regulated systems | Overly heavyweight for a fast-moving campus portal |
| **Incremental** | Step-by-step slices | Medium | Medium | Better | Modular systems needing early working features | Strong fit for module slicing (Auth → Clubs → Projects) |
| **Iterative** | Cyclic refinement | High | High | Good | Evolving UI & UX requirements | Strong fit for refining UI, filters & live dashboard |
| **Agile (Iterative + Incremental)** | Short time-boxed Sprints | **Very High** | **Continuous** | **Excellent** | Dynamic, fast-paced full-stack web apps | **Selected Model** |

### 2.2 Justification Based on the 6 Selection Factors
1. **Project Size & Complexity:** Medium-scale full-stack web app (17 pages, 75 API routes, 20 MySQL tables) naturally modularizes into sprint increments.
2. **Requirement Stability:** Core CRUD and RBAC requirements were clear early, while USJ society catalog structure (18 official clubs, faculty/channel filters) and interactive homepage preview evolved based on feedback.
3. **Customer Involvement:** Iterative testing with fellow USJ undergraduates and society members allowed immediate UI improvements (e.g., adding WhatsApp/Instagram/LinkedIn quick actions and Light/Dark Mode).
4. **Risk Level & Tolerance:** Early Sprint 1 database/auth delivery eliminated integration risk weeks before the final deadline.
5. **Delivery Timeline:** Short 1-week Sprints guarantee a working, testable full-stack product at the end of every week.
6. **Team Expertise:** A 3-member self-organizing student team benefits from Scrum-Lite sprints, GitHub Issues Kanban tracking, and parallel feature branches (`feat/irindu-...`, `feat/hashan-...`, `feat/amiru-...`).

> **Incremental vs. Iterative in Practice:** Every sprint delivered **incremental** working modules (Sprint 1: Auth & Schema; Sprint 2: Official USJ Clubs, Events, Committee & Feed CRUD; Sprint 3: Skill-Based Project Matching, Direct Chat, Admin Console & Deployment) while **iteratively** refining UI usability, validation feedback, and live data visualization across cycles.

---

## 3. Requirements Gathering & Analysis (CSC 1062 — Unit 2)

### 3.1 Elicitation Techniques Applied

| Technique | Stakeholders Engaged | Key Requirements Uncovered |
| --- | --- | --- |
| **Semi-Structured Interviews** | Club committee officers (SCS, IEEE USJ, Rotaract, AIESEC, Gavel) | Need centralized join-request approval, editable committee rosters, event capacity tracking, and direct links to existing Google Join Forms & WhatsApp channels. |
| **Surveys / Questionnaires** | USJ undergraduates across FAS, FMSC, FOE, FOT, FHSS | Students struggle to filter societies by **Faculty** and **Category**, want a live **Skill Match %** for cross-faculty projects, and prefer Light/Dark themes on mobile. |
| **Focus Group** | 6 mixed first-year & senior USJ students reviewing UI mockups | Requested `Ctrl+K` quick search, 1-click bookmarking, interactive live stats on the landing page, and direct mentor messaging without exposing private phone numbers. |
| **Brainstorming** | 3-member project engineering team | Designed the live `% Skill Match` algorithm, 2-way recruitment invitations, transactional event RSVPs, and the Interactive Command Center on `index.html`. |

### 3.2 User Requirements vs. System Requirements

| ID | User Requirement (Plain Language for Stakeholders) | System Requirement (Rigorous Technical Specification for Developers) |
| --- | --- | --- |
| **UR-01 / SR-01** | A USJ student shall be able to discover official campus clubs relevant to their faculty and interests. | `GET /api/clubs` shall query `clubs` joined with `categories`, supporting parameterized filtering by `category`, `faculty`, `channel` (`join_form`/`whatsapp`/`instagram`/`linkedin`), `open`, `search`, and `sort` (`popular`/`rating`/`name`/`newest`), returning JSON within `< 300ms`. |
| **UR-02 / SR-02** | A student shall be able to find open campus projects that match their skills and join a project team. | `GET /api/projects` shall parse each project's `required_skills` JSON array and compute `match_score = round((matchedSkills / totalRequired) * 100)` against the authenticated student's `users.skills`. `POST /api/projects/:id/join` shall toggle membership inside a MySQL ACID transaction enforcing `current_members < team_size`. |
| **UR-03 / SR-03** | A club leader shall be able to manage their society's details, events, committee members, and incoming join requests. | Protected routes (`POST/PUT/DELETE` on `/api/clubs`, `/api/events`, `/api/committee`, and `PUT /api/memberships/requests/:id`) shall verify JWT via `authenticateToken`, enforce ownership via `canManageClub()`, validate payloads with `express-validator`, and persist all updates to MySQL InnoDB tables. |
| **UR-04 / SR-04** | An administrator shall be able to govern societies, user roles, and student contact inquiries. | `/api/admin/*` endpoints shall enforce `authorizeRoles('admin')`, returning `403 Forbidden` for non-admin tokens, allowing club approval/featuring/deletion, user role transitions (`student`/`club_leader`/`admin`), and viewing persisted `contact_messages`. |

### 3.3 Functional Requirements Specification (Complete & Consistent)

| ID | Module | Functional Requirement |
| --- | --- | --- |
| **FR-01** | Authentication & RBAC | Users can register (`student` or `club_leader`), log in, and log out via JWT (`HttpOnly` cookie + Bearer). Three distinct roles (`student`, `club_leader`, `admin`) enforce route-level and UI-level access control. |
| **FR-02** | Official USJ Clubs Directory (CRUD) | Users can browse, search (`Ctrl+K`), filter (6 categories, USJ faculties, Join Form/WhatsApp/Instagram/LinkedIn, Open status), sort, bookmark, review, and view full details of all **18 official USJ clubs**. Leaders/Admins can Create, Update, and Delete clubs. |
| **FR-03** | Skill-Based Project Matching (CRUD) | Authenticated users receive live `% Skill Match` scores on campus projects, filter by skill/status, Create/Update/Delete projects, and atomically Join or Leave teams up to `team_size`. |
| **FR-04** | Campus Events & RSVP (CRUD) | Users can search, filter (mode/club), sort, and toggle transactional RSVPs on campus events (enforcing capacity limits). Leaders/Admins can Create, Update, and Delete events. |
| **FR-05** | Committee Roster Management (CRUD) | Club Leaders and Admins can Create, Read, Update, and Delete leadership committee positions (President, Secretary, Treasurer, Leads) displayed on club detail pages. |
| **FR-06** | Two-Way Recruitment Workflow | Students submit club join requests (`pending`/`approved`/`rejected`); Club Leaders search the Talent Directory (`students.html`) and send targeted invitations; accepting/approving updates `memberships` and `clubs.member_count` atomically. |
| **FR-07** | Social Feed & Mentorship Q&A (CRUD) | Users can Create, Read, Update, and Delete campus posts/Q&As, like posts atomically, and add/delete comments. |
| **FR-08** | Student Profiles & Networking | Each student has a public profile (`profile.html`) displaying faculty, skills, bio, joined clubs, projects, and follow relationships, with a validated Edit Profile modal. |
| **FR-09** | Direct Mentorship Messaging | Authenticated users can send and receive direct messages (`messages.html`) with 5-second live polling and unread badge counts. |
| **FR-10** | Notifications & Contact Inquiries | In-app notifications (`notifications.html`) alert users to invites, approvals, and messages; public contact inquiries (`about.html`) persist to `contact_messages` for Admin review. |
| **FR-11** | Admin Governance Console | Administrators manage society approval/featured status, delete clubs, update user roles/activation status, and review contact inquiries (`admin.html`). |
| **FR-12** | Interactive Homepage & UX Controls | Landing page (`index.html`) provides dynamic time-of-day greeting (`Date()`), 5s USJ photo slider, live MySQL KPI counters, Interactive Command Center (`Project Matcher` / `USJ Societies` / `Campus Events`), Light/Dark theme toggle (`CustomEvent`), and Privacy/Terms modal. |

### 3.4 Quantitative Non-Functional Requirements (Testable Metrics — CSC 1062 Slide 36)

| ID | Category | Property | Quantitative, Testable Requirement | Verification Method |
| --- | --- | --- | --- | --- |
| **NFR-01** | Product | **Speed / Performance** | 95% of REST API read requests (`GET /api/clubs`, `/api/projects`, `/api/events`) shall respond in **≤ 300 ms** on local MySQL; initial page interactive load **≤ 2.0 s**. | Browser Network tab & `curl` timing |
| **NFR-02** | Product | **Security** | **100%** of stored passwords hashed with `bcryptjs` (cost 10); **0** SQL injection bypasses (`?` parameterized queries across all 75 routes); **0** inline JS handlers (strict Helmet CSP); brute-force logins capped at **30 attempts / 15 min**. | Security audit (`TC-02`, `TC-08`) & phpMyAdmin check |
| **NFR-03** | Product | **Reliability & Persistence** | **100%** of CRUD records shall persist across Node.js server restarts via MySQL InnoDB; atomic transactions shall guarantee **0** negative or overflow counts on `rsvp_count`, `member_count`, and `current_members`. | Server restart test + transaction tests (`TC-03`–`TC-06`) |
| **NFR-04** | Product | **Ease of Use / Usability** | A first-time USJ student shall complete registration, filter societies, and join a project within **≤ 3 minutes** without training; responsive layouts shall render without horizontal overflow from **360 px** (mobile) to **1920 px** (desktop). | Responsive viewport & user walkthrough testing |
| **NFR-05** | Product | **Robustness** | Invalid inputs or non-existent IDs shall return structured JSON errors (`400`/`401`/`403`/`404`/`409`/`503`) with **0** uncaught Node.js crashes or stack trace leaks in production mode. | Negative API & client validation tests (`TC-01`, `TC-08`) |
| **NFR-06** | Organizational | **Portability & Standards** | Application shall run identically on macOS, Windows, and Linux using standard HTML5/CSS3/Bootstrap 5/Vanilla JS and Node.js 18+ + MySQL/MariaDB (local XAMPP or SSL cloud DB). | Cross-platform & SSL config check (`db.js`) |
| **NFR-07** | External | **Privacy & Compliance** | Footer shall expose accessible Privacy Policy & Terms of Use disclosures; private user data (`password_hash`) shall never appear in any API response (`0` leaks). | Response payload inspection (`USER_SAFE_COLS`) |

### 3.5 Requirement Prioritization — MoSCoW Matrix (CSC 1062 Slide 39)

| Priority | Requirements Included | Rationale |
| --- | --- | --- |
| **Must Have (M)** | JWT Auth & 3-Role RBAC (`FR-01`); 20-table persistent MySQL database; Full CRUD on **Projects, Clubs, Events, Committee, Posts** (`FR-02`–`FR-05`, `FR-07`); Client & Server validation; Search/Filter/Sort; Responsive Bootstrap 5 UI. | Core CSC 1051 minimum functional requirements and primary problem solution. |
| **Should Have (S)** | Official **18 USJ Societies** across 6 categories with Faculty & Join Form/Social filters; Live `% Skill Match` scoring; Two-way Recruitment (Join Requests + Leader Invites); Student Profiles (`FR-08`); Direct Mentorship Chat (`FR-09`); Admin Console (`FR-11`). | High stakeholder value directly requested in USJ student & committee interviews. |
| **Could Have (C)** | Live Interactive Command Center on Homepage (`FR-12`); Light/Dark Mode with `CustomEvent`; Dynamic Time-of-Day Greeting; `Ctrl+K` shortcut; Cloud Deployment (Render + Cloud MySQL). | Polish and delighters elevating usability and presentation quality. |
| **Won't Have (W)** *(this release)* | Native iOS/Android apps; Paid event payment gateway; Real-time WebRTC video calling; University Active Directory SSO (`@sjp.ac.lk` OAuth). | Out of scope for single-semester timeline; documented as future enhancements. |

---

## 4. System Analysis & UML Design (CSC 1062 — Unit 3)

UML models provide both a **Dynamic (Behavioral) View** (Use Case Diagram, Use Case Scenarios, Sequence Diagram) and a **Static (Structural) View** (Relational Entity-Relationship / Domain Class Model).

### 4.1 UML Use Case Diagram (with Actor Generalization, `<<include>>` & `<<extend>>`)

> **Notation Key (CSC 1062 Unit 3):**
> - **Actor Generalization (`-->|inherits|`):** `Club Leader` inherits all use cases of `Student`, and adds club management use cases.
> - **`<<include>>` (`-.->` pointing to included UC):** Mandatory shared behavior (`Authenticate User`) executed by protected use cases.
> - **`<<extend>>` (`-.->` pointing from extending UC to base UC):** Optional/conditional behavior triggered at specific **Extension Points** (e.g., applying Faculty/Skill filters or showing Capacity/Validation error alerts).

```mermaid
flowchart LR
    %% Actors (External to System Boundary)
    Guest(["👤 Guest Visitor"])
    Student(["👤 Student"])
    Leader(["👤 Club Leader"])
    Admin(["👤 Administrator"])

    %% Actor Generalization (Inheritance)
    Leader ==>|inherits| Student

    subgraph Boundary["UniTalent USJ — Club & Project Matching System"]
        direction TB
        UC_Browse(("Browse 18 USJ Clubs,\nProjects & Events"))
        UC_Filter(("Apply Faculty, Category,\nChannel & Skill Filters"))
        UC_Register(("Register / Login\nAccount"))
        UC_Auth(("Authenticate User\n(JWT + RBAC)"))

        UC_ProjectMatch(("Match & Join/Create\nCampus Project"))
        UC_ApplyClub(("Apply to USJ Club\n& RSVP Events"))
        UC_ProfileFeed(("Manage Profile,\nFeed Posts & Chat"))

        UC_ManageClub(("CRUD Club, Events\n& Committee Roster"))
        UC_ReviewReq(("Approve Requests &\nSend Talent Invites"))

        UC_AdminGov(("Approve/Feature Clubs,\nManage Roles & Inquiries"))

        UC_CapError(("Display Validation /\nCapacity Full Error"))
    end

    %% Guest Associations
    Guest --- UC_Browse
    Guest --- UC_Register

    %% Student Associations
    Student --- UC_Browse
    Student --- UC_ProjectMatch
    Student --- UC_ApplyClub
    Student --- UC_ProfileFeed

    %% Club Leader Specific Associations
    Leader --- UC_ManageClub
    Leader --- UC_ReviewReq

    %% Administrator Associations
    Admin --- UC_AdminGov

    %% <<include>> Dependencies (Base -.-> Included)
    UC_ProjectMatch -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth
    UC_ApplyClub -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth
    UC_ProfileFeed -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth
    UC_ManageClub -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth
    UC_ReviewReq -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth
    UC_AdminGov -.->|"&lt;&lt;include&gt;&gt;"| UC_Auth

    %% <<extend>> Dependencies (Extending -.-> Base at Extension Points)
    UC_Filter -.->|"&lt;&lt;extend&gt;&gt;\n[EP: Filter Selected]"| UC_Browse
    UC_CapError -.->|"&lt;&lt;extend&gt;&gt;\n[EP: Invalid Input / Full]"| UC_ProjectMatch
    UC_CapError -.->|"&lt;&lt;extend&gt;&gt;\n[EP: Invalid Input / Closed]"| UC_ApplyClub
```

### 4.2 Structured Use Case Descriptions (Main Success & Extension Scenarios)

#### UC-01: Match & Join Campus Project Team
- **Initiating Actor:** Student (or Club Leader via inheritance)
- **Preconditions:** User has a registered UniTalent account with at least one profile skill and is logged in (`Authenticate User` included). At least one open project exists in MySQL `projects`.
- **Main Success Scenario:**
  1. The student navigates to `projects.html`.
  2. The system calls `GET /api/projects`, compares `users.skills` with each project's `required_skills`, and displays ranked cards with live `% Skill Match` badges.
  3. The student optionally filters by skill tag or status (`Recruiting`).
  4. The student clicks **Join Project Team** on a recruiting project.
  5. The backend executes `POST /api/projects/:id/join` inside an ACID transaction, inserts a row in `project_members`, increments `projects.current_members`, and returns `200 OK`.
  6. The UI updates the team counter, switches the button to **Leave Team**, and displays a success toast.
- **Extension 1 — Project Team Capacity Reached:**
  - *At Step 5:* If `current_members >= team_size`, the backend rolls back the transaction and returns `409 Conflict ("This project team is already full.")`. The UI displays an error toast and keeps membership unchanged.
- **Extension 2 — Unauthenticated Guest Clicks Join:**
  - *At Step 4:* `authenticateToken` returns `401 Unauthorized`; the frontend prompts the visitor to sign in and redirects to `login.html`.
- **Postconditions:** Student is persistently recorded in `project_members` and `projects.current_members` is accurately incremented by 1.

#### UC-02: Apply to Official USJ Club & Leader Approval
- **Initiating Actors:** Student (applies), Club Leader (approves)
- **Preconditions:** Both accounts are authenticated; target society exists in `clubs` with `is_approved = 1` and `is_open_for_joining = 1`.
- **Main Success Scenario:**
  1. The student filters `clubs.html` by Category (e.g., *Tech, Science & Innovation*) and Faculty (e.g., *FAS*), opens `club-detail.html`, and submits a Join Request with a short motivation message.
  2. The backend validates input and inserts a `pending` row in `join_requests`, notifying the club leader.
  3. The Club Leader opens `club-dashboard.html`, reviews pending applications, and clicks **Approve**.
  4. `PUT /api/memberships/requests/:id` runs a MySQL ACID transaction: updates `join_requests.status = 'approved'`, inserts into `memberships`, increments `clubs.member_count`, and creates a notification for the student.
- **Extension 1 — Club Closed for Joining or Duplicate Application:**
  - *At Step 2:* If `is_open_for_joining = 0` or an active membership/pending request already exists, the API returns `400`/`409` with a descriptive message; no duplicate row is created.
- **Extension 2 — Club Leader Rejects Request:**
  - *At Step 3:* Leader clicks **Reject**; `join_requests.status` becomes `'rejected'`, `memberships` is untouched, and the student receives a status update.
- **Postconditions:** Approved student appears in `memberships`, club roster, and their own LinkedIn-style `profile.html`.

#### UC-03: Manage Club Events & Committee Roster (Full CRUD)
- **Initiating Actor:** Club Leader (or Administrator)
- **Preconditions:** User is logged in with role `club_leader` (owning the club) or `admin`.
- **Main Success Scenario:**
  1. The leader opens `club-dashboard.html` and selects the **Events** or **Committee** tab.
  2. **Create:** Fills the form; client-side `UCC.validateForm()` validates fields; backend (`POST /api/events` or `POST /api/committee/club/:id`) verifies `canManageClub()` and inserts the record (`201 Created`).
  3. **Read:** Dashboard table and public `events.html` / `club-detail.html` fetch and render the persisted MySQL record.
  4. **Update:** Leader clicks **Edit**, modifies fields, submits `PUT`, and updated values persist immediately.
  5. **Delete:** Leader clicks **Delete**, confirms action, sends `DELETE`, and the record is removed from MySQL.
- **Extension 1 — Client or Server Validation Failure:**
  - *At Step 2 or 4:* Missing title, invalid date, or negative capacity triggers inline red `.am-field-error` messages client-side, or `400 Bad Request` from `express-validator` server-side; database remains untouched.
- **Extension 2 — Unauthorized Access Attempt:**
  - *At Step 2–5:* If a regular `student` or leader of a different club invokes the endpoint directly, `canManageClub()` blocks the request with `403 Forbidden`.
- **Postconditions:** MySQL `events` / `committee_members` reflects the exact committed state and survives server restarts.

### 4.3 UML Sequence Diagram — Transactional Club Join Approval Flow

```mermaid
sequenceDiagram
    actor Leader as Club Leader (Browser)
    participant UI as club-dashboard.js (Vanilla JS)
    participant API as Express API (/api/memberships)
    participant Auth as JWT + canManageClub()
    participant DB as MySQL (unitalent_db InnoDB)

    Leader->>UI: Click "Approve" on Student Join Request
    UI->>API: PUT /api/memberships/requests/:id { status: "approved" }
    API->>Auth: Verify HttpOnly JWT Cookie & Club Ownership
    alt Unauthorized / Not Club Leader
        Auth-->>API: 403 Forbidden
        API-->>UI: JSON { message: "Permission denied" }
        UI-->>Leader: Show Red Error Toast
    else Authorized Club Leader
        Auth-->>API: req.user verified
        API->>DB: BEGIN TRANSACTION
        API->>DB: UPDATE join_requests SET status='approved' WHERE id=?
        API->>DB: INSERT INTO memberships (user_id, club_id) VALUES (?, ?)
        API->>DB: UPDATE clubs SET member_count = member_count + 1 WHERE id=?
        API->>DB: INSERT INTO notifications (recipient_id, message) VALUES (?, ?)
        DB-->>API: COMMIT OK
        API-->>UI: 200 OK { message: "Join request approved" }
        UI-->>Leader: Refresh Roster Table & Show Success Toast
    end
```

### 4.4 Database Entity-Relationship Model (Static Structural View — Core Entities of 20 InnoDB Tables)

```mermaid
erDiagram
    USERS ||--o{ CLUBS : "leads (leader_id)"
    CATEGORIES ||--o{ CLUBS : "classifies (category_id)"
    USERS ||--o{ MEMBERSHIPS : "joins"
    CLUBS ||--o{ MEMBERSHIPS : "has members"
    CLUBS ||--o{ COMMITTEE_MEMBERS : "governed by"
    USERS ||--o{ COMMITTEE_MEMBERS : "holds office"
    CLUBS ||--o{ JOIN_REQUESTS : "receives"
    USERS ||--o{ JOIN_REQUESTS : "applies"
    CLUBS ||--o{ INVITATIONS : "sends"
    USERS ||--o{ INVITATIONS : "invited to"
    USERS ||--o{ PROJECTS : "owns (owner_id)"
    CLUBS ||--o{ PROJECTS : "sponsors (club_id)"
    PROJECTS ||--o{ PROJECT_MEMBERS : "recruits"
    USERS ||--o{ PROJECT_MEMBERS : "teammates"
    CLUBS ||--o{ EVENTS : "hosts"
    EVENTS ||--o{ EVENT_RSVPS : "tracks"
    USERS ||--o{ EVENT_RSVPS : "reserves seat"
    USERS ||--o{ POSTS : "publishes"
    POSTS ||--o{ COMMENTS : "has replies"
    POSTS ||--o{ LIKES : "liked by"
    USERS ||--o{ MESSAGES : "sends / receives"
```

> *Supporting lookup & governance tables in `database/schema.sql` (completing all **20 InnoDB tables**): `follows`, `club_reviews`, `saved_clubs`, `notifications`, and `contact_messages`.*
