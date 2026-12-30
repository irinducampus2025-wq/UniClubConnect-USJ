# Final Presentation, Live Demo Script & Viva Q&A Guide (CSC 1051)

Use this exact **10-minute walkthrough** to make sure your group hits every single rubric point in **Section 8 (Final Demonstration)** and **Section 10 (Assessment)**!

---

## 1. Pre-Demo Checklist (15 Minutes Before Viva)
- [ ] XAMPP Control Panel → **Apache** and **MySQL** are GREEN.
- [ ] Open `http://localhost/phpmyadmin` in Tab 1 (keep `unitalent_db` tables visible!).
- [ ] Backend running (`cd backend && npm run dev`) → verify `http://localhost:5050/api/health` shows `"database": "connected"`.
- [ ] Open `http://localhost:5050` (and your deployed URL if deployed) in Tab 2.
- [ ] Open your **GitHub Repository (`unitalent-club-project-matching`)** (Commits, Branches, Pull Requests, Issues, Insights → Contributors) in Tab 3.

---

## 2. 10-Minute Live Demo Runbook (3-Member Split)

### Part A — Problem, Frontend & Bootstrap/JS Features (Member 1: Irindu — 3 mins)
1. **Explain the Problem:** Fragmented USJ club discovery, manual recruitment spreadsheets, and lack of senior-fresher mentorship.
2. **Home Page (`index.html`):**
   - Point out the **Dynamic Time-of-Day Greeting** (`Good Morning/Afternoon/Evening` via `new Date()`).
   - Show the **5-second Auto USJ Hero Photo Slider** (hover to pause), Live MySQL Stats strip (`18 Clubs`, `6 Projects`, `5 Events`), and the **Live Interactive Command Center** (switch live tabs between `Project Matcher`, `USJ Societies`, and `Campus Events` pulling directly from MySQL!).
   - Click the **Light / Dark Mode toggle** in the Navbar (mention it dispatches a JavaScript `CustomEvent('ucc:theme-changed')` and persists in `localStorage`).
   - Show responsive mobile drawer by resizing the browser window (Bootstrap 5 + CSS Grid/Media Queries).
3. **Search, Multi-Filter & Sort (`clubs.html` & `events.html`):**
   - Press `Ctrl + K` to focus `.cir-search`, show all **18 official USJ clubs across 6 categories**, filter by **Category + Faculty (`FAS` / `FMSC` / `FOE` / `All Faculties`) + Join Form / WhatsApp / Instagram / LinkedIn channel**, and sort A–Z.
   - Open `about.html`, intentionally click **Send Inquiry** with empty/bad fields to show **Client-Side JS Form Validation**, then submit a valid inquiry!

### Part B — Auth, Roles & Full CRUD Operations (Member 3: Amiru — 4 mins)
4. **Registration & Login (`register.html` / `login.html`):**
   - Show `.cir-checks` skill selector and client-side password strength validation.
   - Sign in as **Club Leader (`kavindi@sjp.ac.lk` / `Password123!`)** → lands on `club-dashboard.html`.
5. **Demonstrate Full CRUD (Create, Read, Update, Delete) Live:**
   - **Entity 1 — Projects (`projects.html`):** Show live **Skill Match %** scores → Click **Post New Project** (`POST`) → Click **Edit** (`PUT`) → Show **Join/Leave Team** transaction → Click **Delete** (`DELETE`).
   - **Entity 2 — Events:** Click **Create Event** (`POST`) → show it appears on `events.html` → Click **Edit** (`PUT`) to change capacity → Click **Delete** (`DELETE`).
   - **Entity 3 — Committee Members:** Click **Add Leader** (`POST`) → **Edit** role (`PUT`) → **Delete** (`DELETE`).
   - **Entity 4 — Clubs:** Show **New Club** (`POST`), **Edit Club** (`PUT`), and **Delete Club** (`DELETE`).
   - **Entity 5 — Social Feed Posts (`feed.html`):** Publish a Q&A post (`POST`) → **Edit** (`PUT`) → Add & delete comment → **Delete** post (`DELETE`).
6. **Student & Admin Role Demo:**
   - Log out and log in as **Student (`irindu@sjp.ac.lk`)**: show `dashboard.html` (Accept Robotics Lab invitation!), LinkedIn-style `profile.html`, and Direct Chat (`messages.html`).
   - Log in as **Admin (`admin@sjp.ac.lk`)**: open `admin.html` → show **RBAC Role Switcher**, Approve/Feature/Delete clubs, and show the **Contact Inquiry submitted in Part A** live in the Admin table!

### Part C — Backend, MySQL phpMyAdmin & GitHub Collaboration (Member 2: Hashan — 3 mins)
7. **Database Proof (phpMyAdmin):**
   - Switch to `http://localhost/phpmyadmin` → open `unitalent_db` → show the **20 InnoDB tables** (including `projects`, `project_members`, `contact_messages`, and 18 official USJ clubs), Designer/Foreign Key relationships, and refresh `contact_messages` / `users` (show `password_hash` starts with `$2a$10$`, never plaintext!).
8. **Backend Code Walkthrough (`backend/src/`):**
   - Show `config/db.js` (`mysql2` `createPool` + `pool.promise()`), `server.js` (Express, Helmet CSP, CORS, Rate Limiting), `middleware/auth.js` (JWT + RBAC), and parameterized `?` SQL queries preventing SQL injection.
9. **GitHub Collaboration Proof:**
   - Show GitHub Repo → **Branches**, **Pull Requests**, **Issues / Kanban Board**, and **Insights → Contributors** proving all 3 members committed from their own GitHub accounts!

---

## 3. Top 16 Viva Questions & Winning Answers (CSC 1051 + CSC 1062)

1. **Q: How did you integrate Bootstrap without losing your custom dark theme?**  
   *A:* Following Lecture Frontend III ("Overriding Bootstrap Styles"), we link Bootstrap 5.3.3 CDN CSS **first** and our custom `css/styles.css` **second** so our CSS variables and Automark rules cleanly override Bootstrap defaults.
2. **Q: Where did you use DOM Manipulation and JavaScript Custom Events?**  
   *A:* Every page uses `getElementById`, `querySelector`, `querySelectorAll`, `createElement`, and `addEventListener`. In `ui.js` and `auth.js`, we dispatch `new CustomEvent('ucc:theme-changed')` and `new CustomEvent('ucc:auth-changed')` via `document.dispatchEvent()` so the Navbar and Hero Greeting update dynamically without tight coupling.
3. **Q: What is the difference between `var`, `let`, and `const`? Which did you use?**  
   *A:* `var` is function-scoped and hoisted as `undefined`, which causes accidental bugs. We exclusively use block-scoped `const` (default for references/constants) and `let` (for reassignable state like active tab or slider index).
4. **Q: Why did you use Express.js instead of Node's built-in `http` module?**  
   *A:* Native `http` requires manual `if/else` URL routing, stream parsing for JSON bodies, and no middleware pipeline. Express provides modular `Router()`, `express.json()`, URL params (`req.params.id`), static file serving, and security middleware cleanly.
5. **Q: Why did you choose Node.js + Express instead of PHP?**  
   *A:* Both were covered in CSC 1051. Node.js lets us use JavaScript across both frontend and backend, runs a standalone async server with clean REST JSON routes (`GET`/`POST`/`PUT`/`DELETE`), and integrates directly with XAMPP's MySQL via `mysql2` `pool.promise()`.
6. **Q: Why do you start BOTH Apache and MySQL in XAMPP if your backend is Node.js?**  
   *A:* MySQL (port 3306) is the database engine that stores our data and serves Node.js queries; Apache (port 80) is required to run **phpMyAdmin** (which is written in PHP) so we can visually inspect and manage MySQL tables.
7. **Q: How do you prevent SQL Injection?**  
   *A:* Every single query in `backend/src/routes/*.js` uses **parameterized queries (`?` placeholders)** with `mysql2`, never string concatenation or template literals for user input. MySQL compiles the SQL structure first and treats user values strictly as literal data.
8. **Q: How do you prevent XSS (Cross-Site Scripting) in plain HTML/JS?**  
   *A:* Three layers: (1) `UCC.escapeHtml()` escapes `& < > " '` on every dynamic value rendered in the DOM; (2) Helmet sets `Content-Security-Policy: script-src 'self'` with zero inline `onclick`/`onerror` attributes; (3) `xss-clean` sanitizes incoming API payloads.
9. **Q: Why use `pool.promise()` and `async`/`await` in `db.js`?**  
   *A:* A connection pool reuses up to 10 MySQL connections concurrently instead of opening a new TCP handshake per request. `.promise()` lets us use clean `async`/`await` with `try`/`catch` while waiting for disk I/O from MySQL.
10. **Q: How are passwords and sessions secured?**  
    *A:* Passwords are hashed with `bcryptjs` (salt rounds = 10) before `INSERT`. Login verifies using constant-time `bcrypt.compare()` and signs a JWT stored in an `HttpOnly`, `SameSite` cookie (plus Bearer fallback). Protected middleware re-checks `users.is_active` in MySQL on every request.
11. **Q: Which HTTP status codes does your API return?**  
    *A:* `200 OK` (reads/updates/deletes), `201 Created` (new records), `400 Bad Request` (validation errors), `401 Unauthorized` (missing/expired token), `403 Forbidden` (insufficient role/RBAC), `404 Not Found` (missing ID/route), `409 Conflict` (duplicate email/membership), `500`/`503` (server/DB error).
12. **Q: What happens if you restart the Node.js server — is any data lost?**  
    *A:* Zero data is lost because all entities are stored persistently in MySQL on disk, not in volatile RAM arrays.
13. **Q (CSC 1062): Why did your group choose Agile (Iterative + Incremental) instead of Waterfall or V-Model?**  
    *A:* Waterfall and V-Model assume fixed, unchanging requirements and only validate with users at the end. Our campus platform had evolving UX and directory requirements (e.g., expanding to 18 official USJ societies with Faculty & Social Channel filters and a Live Command Center). Agile let us ship working modules incrementally each sprint while iteratively refining UI based on student feedback.
14. **Q (CSC 1062): Explain the difference between Functional and Non-Functional Requirements in your project with testable examples.**  
    *A:* Functional requirements specify *what* the system does (e.g., `FR-03`: compute live `% Skill Match` and allow full Project CRUD). Non-functional requirements specify *how well* it performs using quantitative measures (e.g., `NFR-01`: 95% of read API requests respond in `≤ 300 ms`; `NFR-02`: `100%` bcrypt-hashed passwords and `0` SQLi bypasses; `NFR-04`: responsive from `360 px` to `1920 px`).
15. **Q (CSC 1062): How did you prioritize features when planning your sprints?**  
    *A:* We applied the **MoSCoW method** (`Must Have`: Auth/RBAC, 20-table MySQL DB, 5-entity CRUD, validation; `Should Have`: 18 official USJ clubs with Faculty/Social filters, Skill Match %, Direct Chat, Admin Console; `Could Have`: Live Homepage Command Center, Light/Dark Mode, Cloud Deployment; `Won't Have`: native mobile apps & payment gateway).
16. **Q (CSC 1062): In your UML Use Case Diagram, how did you use `<<include>>`, `<<extend>>`, and Actor Generalization?**  
    *A:* **Actor Generalization:** `Club Leader` inherits all `Student` use cases and adds club/event/committee management. **`<<include>>`:** Protected use cases (*Match & Join Project*, *Apply to Club*, *Manage Club*) all include mandatory `Authenticate User (JWT + RBAC)`. **`<<extend>>`:** Conditional behaviors (*Apply Faculty/Skill Filters* and *Display Validation / Capacity Full Error*) extend base use cases at explicit extension points.
