-- MessMate (Hostel-6) PostgreSQL Initial Schema
-- Migration: 001_init.sql

-- Track applied migrations
CREATE TABLE IF NOT EXISTS schema_migrations (
    filename VARCHAR(255) PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1. Users & Authentication Table (Students & Hostel Wardens/Admins)
CREATE TABLE IF NOT EXISTS users (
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

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);

-- 2. Revoked JWT Tokens (for secure server-side logout)
CREATE TABLE IF NOT EXISTS revoked_tokens (
    jti VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_revoked_tokens_expires_at ON revoked_tokens(expires_at);

-- 3. Weekly Menu Schedule
CREATE TABLE IF NOT EXISTS weekly_menu (
    id SERIAL PRIMARY KEY,
    day_of_week VARCHAR(15) NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    items JSONB NOT NULL,
    special_tag VARCHAR(50),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (day_of_week, meal_type)
);

-- 4. Meal Attendance & Headcount (Opt-In / Opt-Out)
CREATE TABLE IF NOT EXISTS meal_attendance (
    id SERIAL PRIMARY KEY,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    meal_date DATE NOT NULL,
    meal_type VARCHAR(15) NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'snacks', 'dinner')),
    status VARCHAR(20) NOT NULL DEFAULT 'attending' CHECK (status IN ('attending', 'opted_out')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (student_id, meal_date, meal_type)
);

CREATE INDEX IF NOT EXISTS idx_meal_attendance_date_type ON meal_attendance(meal_date, meal_type);

-- 5. Meal Ratings & Multidimensional Reviews
CREATE TABLE IF NOT EXISTS meal_ratings (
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

CREATE INDEX IF NOT EXISTS idx_meal_ratings_date_type ON meal_ratings(rating_date, meal_type);
CREATE INDEX IF NOT EXISTS idx_meal_ratings_created_at ON meal_ratings(created_at DESC);

-- 6. Polls & Voting Tables
CREATE TABLE IF NOT EXISTS polls (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'Special Menu',
    created_by VARCHAR(36) REFERENCES users(id) ON DELETE SET NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_polls_active_expires ON polls(is_active, expires_at);

CREATE TABLE IF NOT EXISTS poll_options (
    id VARCHAR(36) PRIMARY KEY,
    poll_id VARCHAR(36) NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_text VARCHAR(200) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    UNIQUE (poll_id, id)
);

CREATE INDEX IF NOT EXISTS idx_poll_options_poll_id ON poll_options(poll_id);

CREATE TABLE IF NOT EXISTS poll_votes (
    id SERIAL PRIMARY KEY,
    poll_id VARCHAR(36) NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id VARCHAR(36) NOT NULL,
    student_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    voted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (poll_id, student_id),
    FOREIGN KEY (poll_id, option_id) REFERENCES poll_options(poll_id, id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_poll_votes_poll_option ON poll_votes(poll_id, option_id);

-- 7. Feedback & Grievances Table
CREATE TABLE IF NOT EXISTS grievances (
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

CREATE INDEX IF NOT EXISTS idx_grievances_student_created ON grievances(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_grievances_status_priority ON grievances(status, priority);
