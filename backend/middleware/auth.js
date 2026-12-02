const jwt = require("jsonwebtoken");
const env = require("../config/env");
const db = require("../config/db");

/**
 * Middleware: verifies Bearer JWT, ensures token has not been revoked,
 * and loads fresh user details from PostgreSQL.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res.status(401).json({ error: "Authentication required. Please sign in." });
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch (err) {
      return res.status(401).json({ error: "Invalid or expired session token. Please sign in again." });
    }

    if (payload.jti) {
      const revokedResult = await db.query(
        "SELECT 1 FROM revoked_tokens WHERE jti = $1 AND expires_at > NOW()",
        [payload.jti]
      );
      if (revokedResult.rowCount > 0) {
        return res.status(401).json({ error: "Session has been signed out. Please log in again." });
      }
    }

    const userResult = await db.query(
      `SELECT id, username, roll_number, full_name, email, room_number, role, is_active
       FROM users
       WHERE id = $1`,
      [payload.sub]
    );

    if (userResult.rowCount === 0 || !userResult.rows[0].is_active) {
      return res.status(401).json({ error: "Account not found or inactive." });
    }

    const u = userResult.rows[0];
    req.user = {
      id: u.id,
      username: u.username,
      rollNo: u.roll_number,
      name: u.full_name,
      email: u.email,
      room: u.room_number,
      role: u.role
    };
    req.tokenPayload = payload;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Middleware factory: restricts route access to specific user roles.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied. Insufficient permissions." });
    }
    return next();
  };
}

module.exports = {
  authenticate,
  requireRole
};
