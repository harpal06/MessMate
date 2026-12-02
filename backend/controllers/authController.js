const crypto = require("crypto");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const env = require("../config/env");
const { validateLoginInput } = require("../utils/validators");

async function login(req, res, next) {
  try {
    const check = validateLoginInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { identifier, password, role } = check.value;

    const result = await db.query(
      `SELECT id, username, password_hash, roll_number, full_name, email, room_number, role, is_active
       FROM users
       WHERE LOWER(username) = LOWER($1) OR LOWER(roll_number) = LOWER($1)
       LIMIT 1`,
      [identifier]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const userRow = result.rows[0];
    if (!userRow.is_active) {
      return res.status(403).json({ error: "This account is deactivated. Contact the hostel warden." });
    }

    const passwordMatches = await bcrypt.compare(password, userRow.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    if (role && userRow.role !== role) {
      return res.status(403).json({
        error: `This account is registered as '${userRow.role}'. Please select the matching login tab.`
      });
    }

    const jti = crypto.randomUUID();
    const token = jwt.sign(
      {
        sub: userRow.id,
        role: userRow.role,
        jti
      },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn }
    );

    return res.json({
      token,
      user: {
        id: userRow.id,
        username: userRow.username,
        rollNo: userRow.roll_number,
        name: userRow.full_name,
        email: userRow.email,
        room: userRow.room_number,
        role: userRow.role
      }
    });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    const payload = req.tokenPayload;
    if (payload && payload.jti && payload.exp) {
      const expiresAt = new Date(payload.exp * 1000).toISOString();
      await db.query(
        `INSERT INTO revoked_tokens (jti, expires_at)
         VALUES ($1, $2)
         ON CONFLICT (jti) DO NOTHING`,
        [payload.jti, expiresAt]
      );
      await db.query("DELETE FROM revoked_tokens WHERE expires_at <= NOW()");
    }
    return res.json({ message: "Signed out successfully." });
  } catch (err) {
    return next(err);
  }
}

async function me(req, res) {
  return res.json({ user: req.user });
}

module.exports = {
  login,
  logout,
  me
};
