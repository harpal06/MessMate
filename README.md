# 🍽️ MessMate — Smart Hostel Mess Management System

**MessMate** is a full-stack, multi-user hostel mess management web application built for **Hostel-6**. It connects hostel students and the Mess Warden / Administration through a PostgreSQL-backed REST API, role-based authentication, live attendance tracking, meal ratings, democratic food polls, grievance ticketing, and real-time analytics.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    B["Browser (HTML, Tailwind CSS, JS, Chart.js)"]
    API["Node.js + Express REST API"]
    MW["Security Middleware (Helmet, CORS, Rate Limit, JWT, RBAC)"]
    CTRL["Controllers & Input Validators"]
    DB[("PostgreSQL Database")]

    B -- "HTTPS / JSON + Bearer JWT" --> API
    API --> MW --> CTRL
    CTRL -- "Parameterized SQL (pg Pool)" --> DB
    DB -- "Rows & Aggregations" --> CTRL
    CTRL -- "JSON / CSV Response" --> B
```

### How Data Flows End-to-End
1. **Frontend (`index.html`, `js/config.js`, `js/api.js`, `js/store.js`, `js/app.js`, `js/analytics.js`)**:
   - Sends authenticated `fetch()` requests to `API_BASE_URL` (defined in `js/config.js`).
   - Attaches the signed JWT token in the `Authorization: Bearer <token>` header (stored only in `sessionStorage` for the active browser tab, never storing passwords in `localStorage`).
2. **Backend (`backend/server.js`)**:
   - Applies security headers (`helmet`), origin allowlist (`cors`), request body size limit (`100kb`), and rate limiting (`express-rate-limit`).
   - Routes requests to `backend/routes/*.js`, enforces authentication and role permissions (`authenticate`, `requireRole`), validates inputs (`backend/utils/validators.js`), and runs parameterized SQL queries (`pg`).
3. **Database (`PostgreSQL`)**:
   - Stores users, weekly menus, meal attendance declarations, 4-factor ratings, polls/votes, grievances, and revoked JWT IDs with foreign keys and unique constraints.

---

## 📁 Project Structure

```text
messmate/
├── index.html                        # Student & Admin single-page UI (Tailwind CSS + Chart.js)
├── css/styles.css                    # Custom theme styles, pills, toast container, chart sizing
├── js/
│   ├── config.js                     # Environment-aware API_BASE_URL (localhost vs GitHub Pages)
│   ├── api.js                        # Fetch wrapper handling JWT tokens and HTTP error parsing
│   ├── data.js                       # Non-sensitive UI helpers (date formatting, HTML escaping)
│   ├── store.js                      # API-backed frontend state store
│   ├── analytics.js                  # Chart.js charts & dish leaderboards
│   └── app.js                        # UI routing, forms, modals, and rendering
├── launch.bat                        # Opens http://localhost:5000 in browser
├── api-spec.md                       # PostgreSQL schema & REST API reference
└── backend/
    ├── package.json                  # Dependencies and npm scripts
    ├── .env.example                  # Template environment variables
    ├── server.js                     # Express app configuration and startup
    ├── config/
    │   ├── env.js                    # Loads & validates .env configuration
    │   └── db.js                     # PostgreSQL connection pool (pg)
    ├── db/
    │   ├── migrations/001_init.sql   # Database tables, constraints, and indexes
    │   ├── migrate.js                # SQL migration runner
    │   └── seed.js                   # Seeds admin, sample students, menu, polls, ratings, grievances
    ├── middleware/
    │   ├── auth.js                   # JWT verification, revocation check, and requireRole()
    │   ├── rateLimiter.js            # Brute-force protection on login and API endpoints
    │   └── errorHandler.js           # Safe PostgreSQL & HTTP error responses
    ├── utils/
    │   ├── date.js                   # Timezone-consistent hostel date/day helpers
    │   └── validators.js             # Server-side input validation for every endpoint
    ├── controllers/                  # Business logic for auth, users, menu, attendance, ratings, polls, feedback, analytics
    ├── routes/                       # Express route definitions with RBAC middleware
    └── tests/
        └── api.test.js               # Automated integration tests (`node --test`)
```

---

## 🗄️ Database Tables & Relationships

| Table | Purpose | Key Relationships & Constraints |
| :--- | :--- | :--- |
| `users` | Stores student and admin accounts with `bcrypt` `password_hash` | `username`, `roll_number`, `email` are `UNIQUE`; `role IN ('student', 'admin')` |
| `revoked_tokens` | Stores logged-out JWT `jti` values until expiry | Prevents reuse of signed-out tokens |
| `weekly_menu` | 7-day × 4-meal schedule (`items` stored as `JSONB`) | `UNIQUE (day_of_week, meal_type)` |
| `meal_attendance` | Per-student, per-date, per-meal `attending` / `opted_out` | `student_id -> users(id)` (`ON DELETE CASCADE`); `UNIQUE (student_id, meal_date, meal_type)` |
| `meal_ratings` | 4-factor scores (`taste`, `hygiene`, `quantity`, `service`) + generated `average_score` | `student_id -> users(id)`; `UNIQUE (student_id, rating_date, meal_type)` |
| `polls` | Admin-created polls with `expires_at` and `is_active` | `created_by -> users(id)` |
| `poll_options` | Choices belonging to a poll | `poll_id -> polls(id)` (`ON DELETE CASCADE`) |
| `poll_votes` | Individual student votes | `UNIQUE (poll_id, student_id)` enforces 1 vote per student per poll; composite FK ensures option belongs to poll |
| `grievances` | Student complaints/suggestions, status, and warden reply | `student_id -> users(id)` (`ON DELETE CASCADE`) |

---

## 🔐 Authentication & Security

- **Password Hashing**: Passwords are never stored in plaintext; `bcrypt` (10 salt rounds) hashes passwords during seeding and when an admin creates student accounts.
- **Admin-Managed Student Accounts**: Public self-registration is disabled. Admins create student accounts from the **Student Accounts** tab (`POST /api/users/students`).
- **JWT + Server-Side Revocation**: On login (`POST /api/auth/login`), the server verifies the password and role, then returns a signed JWT containing `sub` (user ID), `role`, and a unique `jti`. Calling `POST /api/auth/logout` records the `jti` in `revoked_tokens`.
- **Server-Side RBAC**: Every protected route uses `authenticate`, and admin operations enforce `requireRole('admin')`. Students can only read/manage their own attendance and private grievance tickets.
- **Web Hardening**: Includes `helmet` security headers, strict `cors` allowlist, rate limiting on `/api/auth/login`, parameterized SQL queries, HTML escaping in the UI to prevent XSS, and CSV formula-injection neutralization on export.

---

## 💻 Local Setup Guide (Windows / Beginner Friendly)

### Step 1: Install Prerequisites
1. **Node.js (v20 LTS or newer)**: Download from [https://nodejs.org](https://nodejs.org) and verify in PowerShell:
   ```powershell
   node -v
   npm -v
   ```
2. **PostgreSQL (v15 or newer)**: Download from [https://www.postgresql.org/download/windows/](https://www.postgresql.org/download/windows/) (remember the `postgres` superuser password you choose during installation). Verify:
   ```powershell
   psql --version
   ```

### Step 2: Create the PostgreSQL Database
Open **pgAdmin 4** or PowerShell (`psql -U postgres`) and create the database:
```sql
CREATE DATABASE messmate;
```

### Step 3: Configure Environment Variables
1. Navigate to the `backend` folder:
   ```powershell
   cd backend
   ```
2. Copy `.env.example` to `.env`:
   ```powershell
   Copy-Item .env.example .env
   ```
3. Edit `backend/.env`:
   - Set `DATABASE_URL` with your PostgreSQL password, e.g.:
     `DATABASE_URL=postgresql://postgres:your_password@localhost:5432/messmate`
   - Generate a secure `JWT_SECRET`:
     ```powershell
     node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
     ```
   - Optionally customize `SEED_ADMIN_PASSWORD` and `SEED_STUDENT_PASSWORD`.

### Step 4: Install Dependencies, Migrate & Seed Database
Inside `backend/`:
```powershell
npm install
npm run db:setup
```
`npm run db:setup` runs `db/migrate.js` (creates all tables/indexes) followed by `db/seed.js` (inserts sample warden/student accounts, 7-day menu, sample polls, ratings, attendance, and grievances).

**Seeded Sample Accounts** (passwords come from `SEED_ADMIN_PASSWORD` / `SEED_STUDENT_PASSWORD` in `.env`, or the defaults documented in `.env.example`):
- **Mess Warden / Admin**: username `warden`
- **Sample Students**: usernames `disha` (Roll `CS21B042`), `meera` (`CS21B018`), `rhea` (`EC21B031`), `nikita` (`ME21B009`)

### Step 5: Run the Application
Inside `backend/`:
```powershell
npm start
```
Then open **[http://localhost:5000](http://localhost:5000)** in your browser (or double-click `launch.bat` in the project root).

> **Tip:** If you prefer serving the frontend separately (for example via VS Code Live Server on `http://127.0.0.1:5500`), ensure that origin is listed in `CORS_ORIGINS` in `backend/.env`.

---

## 🧪 Running Automated Tests

Ensure PostgreSQL is running and `backend/.env` points to a database safe for testing (or set `TEST_DATABASE_URL` to a dedicated test database):
```powershell
cd backend
npm test
```
The test suite in [backend/tests/api.test.js](backend/tests/api.test.js) uses Node's built-in test runner (`node --test`) to verify:
- Authentication, wrong-role rejection, and JWT logout revocation
- Student vs. Admin RBAC protection
- Admin student account creation and duplicate rejection
- Menu updates reflected to students
- Multi-student attendance updates and past-date rejection
- Poll voting, duplicate-vote blocking (`409`), and closed/expired poll rejection
- 4-factor meal ratings, duplicate rating prevention, and 48-hour feed
- Private student grievance scoping, warden replies, and CSV export
- Live PostgreSQL analytics aggregations

---

## 🚀 Online Deployment Guide (GitHub Pages + Render/Railway + Neon/Supabase)

Because GitHub Pages only hosts static files (`HTML`, `CSS`, `JS`), the Node.js backend and PostgreSQL database are hosted separately and connected via HTTPS:

1. **Managed PostgreSQL (Neon or Supabase)**:
   - Create a free PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
   - Copy the connection string (`DATABASE_URL`).
2. **Backend Hosting (Render or Railway)**:
   - Create a new Web Service pointing to the `backend/` root directory.
   - Build Command: `npm install`
   - Start Command: `npm run migrate && npm start` (run `npm run seed` once via shell if you want initial demo records).
   - Add environment variables:
     - `NODE_ENV=production`
     - `DATABASE_URL=<your-managed-postgres-url>`
     - `DB_SSL=true`
     - `JWT_SECRET=<64-char-random-hex>`
     - `CORS_ORIGINS=https://<your-github-username>.github.io`
3. **Frontend on GitHub Pages**:
   - Update `PRODUCTION_API_BASE_URL` in [js/config.js](js/config.js) (or the `<meta name="messmate-api-url">` tag in [index.html](index.html)) to your deployed backend URL, e.g. `https://messmate-api.onrender.com/api`.
   - Commit and push `index.html`, `css/`, and `js/` (never commit `.env`!) and enable **GitHub Pages** from the repository's `main` branch.

---

## 📡 API Reference

See [api-spec.md](api-spec.md) for the complete database schema and REST endpoint specification.
