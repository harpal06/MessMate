const db = require("../config/db");
const { getHostelDateString, isValidDateString } = require("../utils/date");
const { MEAL_TYPES, validateAttendanceInput } = require("../utils/validators");

async function getMyAttendance(req, res, next) {
  try {
    const date = (req.query.date || getHostelDateString()).trim();
    if (!isValidDateString(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must be YYYY-MM-DD." });
    }

    const result = await db.query(
      `SELECT meal_type, status, updated_at
       FROM meal_attendance
       WHERE student_id = $1 AND meal_date = $2`,
      [req.user.id, date]
    );

    const attendance = {};
    for (const meal of MEAL_TYPES) {
      attendance[meal] = "attending";
    }
    for (const row of result.rows) {
      attendance[row.meal_type] = row.status;
    }

    return res.json({ date, attendance });
  } catch (err) {
    return next(err);
  }
}

async function toggleAttendance(req, res, next) {
  try {
    const check = validateAttendanceInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { mealDate, mealType, status } = check.value;

    const result = await db.query(
      `INSERT INTO meal_attendance (student_id, meal_date, meal_type, status, updated_at)
       VALUES ($1, $2, $3, $4, NOW())
       ON CONFLICT (student_id, meal_date, meal_type)
       DO UPDATE SET
         status = EXCLUDED.status,
         updated_at = NOW()
       RETURNING meal_date, meal_type, status, updated_at`,
      [req.user.id, mealDate, mealType, status]
    );

    const row = result.rows[0];
    return res.json({
      date: mealDate,
      mealType: row.meal_type,
      status: row.status,
      updatedAt: row.updated_at
    });
  } catch (err) {
    return next(err);
  }
}

async function getAttendanceSummary(req, res, next) {
  try {
    const date = (req.query.date || getHostelDateString()).trim();
    if (!isValidDateString(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must be YYYY-MM-DD." });
    }

    const totalRes = await db.query(
      `SELECT COUNT(*)::int AS total_students
       FROM users
       WHERE role = 'student' AND is_active = TRUE`
    );
    const totalStudents = totalRes.rows[0]?.total_students || 0;

    const optOutRes = await db.query(
      `SELECT ma.meal_type, COUNT(*)::int AS opted_out_count
       FROM meal_attendance ma
       JOIN users u ON u.id = ma.student_id
       WHERE ma.meal_date = $1
         AND ma.status = 'opted_out'
         AND u.role = 'student'
         AND u.is_active = TRUE
       GROUP BY ma.meal_type`,
      [date]
    );

    const optedOutMap = {};
    for (const row of optOutRes.rows) {
      optedOutMap[row.meal_type] = row.opted_out_count;
    }

    const summary = {};
    for (const meal of MEAL_TYPES) {
      const optedOut = optedOutMap[meal] || 0;
      summary[meal] = {
        expected: totalStudents,
        optedOut,
        attended: Math.max(0, totalStudents - optedOut)
      };
    }

    return res.json({ date, totalStudents, summary });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMyAttendance,
  toggleAttendance,
  getAttendanceSummary
};
