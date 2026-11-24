# 📡 MessMate (Hostel-6) Backend Specification & Database Schema

> **Documentation note:** This is a proposed backend architecture and API design for a future version of MessMate. These database tables and REST API endpoints are not currently implemented. The present academic prototype runs on HTML, CSS, JavaScript, and browser LocalStorage.

This document outlines the updated relational database schema, data models, and REST API specification for scaling **MessMate** for **Hostel-6 (200 Residents)** into a production client-server architecture with Node.js/Express, Python/FastAPI, or Spring Boot.

---

## 🗄️ Relational Database Schema (PostgreSQL / SQLite)

```sql
-- 1. Users & Authentication Table (Students & Hostel Wardens)
CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    roll_number VARCHAR(20) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    room_number VARCHAR(20) NOT NULL,
    role VARCHAR(20) DEFAULT 'student' CHECK (role IN ('student', 'admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Weekly Menu Schedule (Streamlined without calories or allergens)
CREATE TABLE weekly_menu (
    id SERIAL PRIMARY KEY,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    items JSONB NOT NULL, -- e.g. ["Dal Tadka", "Paneer Butter Masala", "Phulka Roti"]
    special_tag VARCHAR(50), -- e.g. "Chef's Special", "Punjabi Feast"
    UNIQUE (day_of_week, meal_type)
);

-- 3. Meal Attendance & Headcount Table (Opt-In / Opt-Out)
CREATE TABLE meal_attendance (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    meal_date DATE NOT NULL,
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    status VARCHAR(20) DEFAULT 'attending' CHECK (status IN ('attending', 'opted_out')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, meal_date, meal_type)
);

-- 4. Meal Ratings & Multidimensional Reviews
CREATE TABLE meal_ratings (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    rating_date DATE NOT NULL,
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    dish_summary VARCHAR(150),
    score_taste NUMERIC(2,1) CHECK (score_taste BETWEEN 1.0 AND 5.0),
    score_hygiene NUMERIC(2,1) CHECK (score_hygiene BETWEEN 1.0 AND 5.0),
    score_quantity NUMERIC(2,1) CHECK (score_quantity BETWEEN 1.0 AND 5.0),
    score_service NUMERIC(2,1) CHECK (score_service BETWEEN 1.0 AND 5.0),
    average_score NUMERIC(2,1) GENERATED ALWAYS AS ((score_taste + score_hygiene + score_quantity + score_service) / 4.0) STORED,
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Polls & Voting Tables
CREATE TABLE polls (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(50) DEFAULT 'Special Menu',
    created_by VARCHAR(36) REFERENCES users(id),
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE poll_options (
    id VARCHAR(36) PRIMARY KEY,
    poll_id VARCHAR(36) REFERENCES polls(id) ON DELETE CASCADE,
    option_text VARCHAR(200) NOT NULL
);

CREATE TABLE poll_votes (
    id SERIAL PRIMARY KEY,
    poll_id VARCHAR(36) REFERENCES polls(id) ON DELETE CASCADE,
    option_id VARCHAR(36) REFERENCES poll_options(id) ON DELETE CASCADE,
    student_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    voted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (poll_id, student_id)
);

-- 6. Feedback & Grievances Table
CREATE TABLE grievances (
    id VARCHAR(36) PRIMARY KEY,
    student_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    category VARCHAR(50) NOT NULL, -- "Food Quality", "Hygiene & Cleanliness", "Timings & Queue", "Menu Variety", "Water & Facilities"
    priority VARCHAR(20) DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
    subject VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'Open' CHECK (status IN ('Open', 'In Progress', 'Resolved')),
    admin_response TEXT,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🌐 Core REST API Endpoints

### 1. Authentication & Session
**Future implementation requirement:** The proposed backend should use secure password hashing, server-side authentication, and protected routes. The current frontend demo credentials are not a secure authentication system.
* `POST /api/auth/login`: Authenticate student or admin (`username`, `password`, `role`). Returns JWT token and session user details.
* `POST /api/auth/logout`: Invalidate user token and clear session.
* `GET /api/auth/me`: Fetch currently logged-in user profile and room details.

### 2. Menu Management
* `GET /api/menu/weekly`: Retrieve entire 7-day rotating schedule with dish items and theme badges.
* `GET /api/menu/today`: Retrieve today's meals with active timing window.
* `PUT /api/menu/:day/:mealType`: Warden updates dishes (array of strings) and special theme badge.

### 3. Attendance & Headcount
* `POST /api/attendance/toggle`: Declare attendance (`attending` or `opted_out`) for a specific date and meal.
* `GET /api/attendance/summary?date=YYYY-MM-DD`: Returns total headcount (200 residents), attending students, and registered opt-outs.

### 4. Ratings & Feedback
* `POST /api/ratings`: Submit 4-factor review (taste, hygiene, quantity, service) with optional comments.
* `GET /api/ratings/recent`: Fetch stream of latest reviews for the past 48 hours.
* `POST /api/feedback`: Student submits a grievance or suggestion ticket.
* `PATCH /api/feedback/:id/status`: Warden updates ticket status (`Open` $\rightarrow$ `In Progress` $\rightarrow$ `Resolved`) and adds official response remarks.

### 5. Polls & Democratic Voting
* `GET /api/polls`: List all active and past polls with live percentage tallies and user vote status.
* `POST /api/polls/:id/vote`: Submit one vote for a poll option. The database should enforce one vote per student per poll using a unique constraint on `(poll_id, student_id)`.*
* `POST /api/polls`: Warden publishes a new poll with custom title, description, and options.
* `PATCH /api/polls/:id/status`: Warden closes or reactivates a poll.
