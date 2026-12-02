# 📡 MessMate (Hostel-6) Backend Specification & Database Schema

This document describes the implemented PostgreSQL relational schema and REST API endpoints powering **MessMate**.

---

## 🗄️ Relational Database Schema (PostgreSQL)

Defined in [`backend/db/migrations/001_init.sql`](backend/db/migrations/001_init.sql):

```sql
-- 1. Users & Authentication Table (Students & Hostel Wardens/Admins)
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    roll_number VARCHAR(20) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Revoked JWT Tokens (for server-side logout invalidation)
CREATE TABLE revoked_tokens (
    jti VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Weekly Menu Schedule
CREATE TABLE weekly_menu (
    id SERIAL PRIMARY KEY,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    items JSONB NOT NULL,
    special_tag VARCHAR(50),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (day_of_week, meal_type)
);

-- 4. Meal Attendance & Headcount (Opt-In / Opt-Out)
CREATE TABLE meal_attendance (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    meal_date DATE NOT NULL,
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    status VARCHAR(20) NOT NULL DEFAULT 'attending' CHECK (status IN ('attending', 'opted_out')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, meal_date, meal_type)
);

-- 5. Meal Ratings & Multidimensional Reviews
CREATE TABLE meal_ratings (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating_date DATE NOT NULL,
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    dish_summary VARCHAR(200) NOT NULL,
    score_taste NUMERIC(2,1) NOT NULL CHECK (score_taste BETWEEN 1.0 AND 5.0),
    score_hygiene NUMERIC(2,1) NOT NULL CHECK (score_hygiene BETWEEN 1.0 AND 5.0),
    score_quantity NUMERIC(2,1) NOT NULL CHECK (score_quantity BETWEEN 1.0 AND 5.0),
    score_service NUMERIC(2,1) NOT NULL CHECK (score_service BETWEEN 1.0 AND 5.0),
    average_score NUMERIC(3,2) GENERATED ALWAYS AS (
        ROUND((score_taste + score_hygiene + score_quantity + score_service) / 4.0, 2)
    ) STORED,
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, rating_date, meal_type)
);

-- 6. Polls, Options & Votes
CREATE TABLE polls (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'Special Menu',
    created_by VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE poll_options (
    id VARCHAR(36) PRIMARY KEY,
    poll_id VARCHAR(36) NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_text VARCHAR(200) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (poll_id, id)
);

CREATE TABLE poll_votes (
    id SERIAL PRIMARY KEY,
    poll_id VARCHAR(36) NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (poll_id, student_id),
    FOREIGN KEY (poll_id, option_id) REFERENCES poll_options(poll_id, id) ON DELETE CASCADE
);

-- 7. Feedback & Grievances
CREATE TABLE grievances (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
    admin_response TEXT,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## 🌐 Implemented REST API Endpoints

All protected endpoints expect an `Authorization: Bearer <token>` header.

### 1. Health & Hostel Metadata
* `GET /api/health` — Checks server and PostgreSQL connectivity.
* `GET /api/meta` — Returns hostel name, active student count, current date/day, and meal timing windows.

### 2. Authentication & Session
* `POST /api/auth/login` — Authenticates student or admin (`username` or `rollNumber`, `password`, `role`) using `bcrypt` and returns a signed JWT + user profile. Rate-limited.
* `POST /api/auth/logout` — Revokes the current JWT's `jti` in `revoked_tokens`.
* `GET /api/auth/me` — Returns the authenticated user's profile.

### 3. Student Account Management (Admin Only)
* `GET /api/users/students` — Lists all registered student accounts (without password hashes).
* `POST /api/users/students` — Admin creates a new student account (`username`, `password`, `fullName`, `rollNumber`, `email`, `roomNumber`) with `bcrypt` password hashing.

### 4. Menu Management
* `GET /api/menu/weekly` — Returns the 7-day rotating menu and meal timings.
* `GET /api/menu/today` — Returns today's meals in the configured hostel timezone.
* `PUT /api/menu/:day/:mealType` — **Admin only.** Updates dish items and special tag for a day/meal slot.

### 5. Attendance & Headcount
* `GET /api/attendance/my?date=YYYY-MM-DD` — **Student only.** Returns the logged-in student's attendance status (`attending` / `opted_out`) for each meal on that date.
* `POST /api/attendance/toggle` — **Student only.** Declares `attending` or `opted_out` for a meal on today or a future date (past dates rejected).
* `GET /api/attendance/summary?date=YYYY-MM-DD` — **Admin only.** Aggregates real active student count, attending count, and opted-out count per meal slot.

### 6. Meal Ratings
* `GET /api/ratings/recent` — Returns meal ratings submitted within the past 48 hours.
* `POST /api/ratings` — **Student only.** Submits a 4-factor rating (`taste`, `hygiene`, `quantity`, `service` in `1..5`) + optional comment. Enforces one rating per student per meal per date (`409` on duplicate).

### 7. Polls & Voting
* `GET /api/polls` — Lists all polls with option vote counts, `totalVotes`, `status` (`active` / `closed`), and `userVoteOptionId`.
* `POST /api/polls/:id/vote` — **Student only.** Submits one vote for a poll option. Rejects closed/expired polls (`400`) and duplicate votes (`409`).
* `POST /api/polls` — **Admin only.** Creates a new poll and its options in a database transaction.
* `PATCH /api/polls/:id/status` — **Admin only.** Closes or reactivates a poll.
* `DELETE /api/polls/:id` — **Admin only.** Deletes a poll and cascades its options/votes.

### 8. Grievances & CSV Export
* `GET /api/feedback` — Students receive **only their own** grievances; Admins receive **all** grievances.
* `POST /api/feedback` — **Student only.** Submits a new grievance ticket (`Open`).
* `PATCH /api/feedback/:id/status` — **Admin only.** Updates ticket status (`Open` / `In Progress` / `Resolved`) and official `adminResponse`.
* `GET /api/feedback/export` — **Admin only.** Generates and streams `MessMate_Grievances.csv` with UTF-8 BOM and CSV formula-injection neutralization.

### 9. Admin Analytics
* `GET /api/analytics?date=YYYY-MM-DD` — **Admin only.** Computes live KPIs, today's meal attendance breakdown, 7-day satisfaction trajectory, and top/bottom dish leaderboards directly from PostgreSQL.
