const crypto = require("crypto");
const bcrypt = require("bcrypt");
const db = require("../config/db");
const { validateCreateStudentInput } = require("../utils/validators");

const BCRYPT_ROUNDS = 10;

async function listStudents(req, res, next) {
  try {
    const result = await db.query(
      `SELECT id, username, roll_number, full_name, email, room_number, is_active, created_at
       FROM users
       WHERE role = 'student'
       ORDER BY created_at DESC`
    );

    const students = result.rows.map((row) => ({
      id: row.id,
      username: row.username,
      rollNo: row.roll_number,
      name: row.full_name,
      email: row.email,
      room: row.room_number,
      isActive: row.is_active,
      createdAt: row.created_at
    }));

    return res.json({ students });
  } catch (err) {
    return next(err);
  }
}

async function createStudent(req, res, next) {
  try {
    const check = validateCreateStudentInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { username, password, fullName, rollNumber, email, roomNumber } = check.value;

    const existing = await db.query(
      `SELECT username, roll_number, email
       FROM users
       WHERE LOWER(username) = LOWER($1)
          OR LOWER(roll_number) = LOWER($2)
          OR LOWER(email) = LOWER($3)
       LIMIT 1`,
      [username, rollNumber, email]
    );

    if (existing.rowCount > 0) {
      return res.status(409).json({
        error: "A user with that username, roll number, or email already exists."
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const id = `STU-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const insertResult = await db.query(
      `INSERT INTO users (id, username, password_hash, roll_number, full_name, email, room_number, role)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'student')
       RETURNING id, username, roll_number, full_name, email, room_number, role, is_active, created_at`,
      [id, username, passwordHash, rollNumber, fullName, email, roomNumber]
    );

    const s = insertResult.rows[0];
    return res.status(201).json({
      student: {
        id: s.id,
        username: s.username,
        rollNo: s.roll_number,
        name: s.full_name,
        email: s.email,
        room: s.room_number,
        role: s.role,
        isActive: s.is_active,
        createdAt: s.created_at
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listStudents,
  createStudent
};
