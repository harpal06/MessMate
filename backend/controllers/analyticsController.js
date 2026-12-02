const db = require("../config/db");
const { getHostelDateString, isValidDateString } = require("../utils/date");
const { MEAL_TYPES } = require("../utils/validators");

async function getAdminAnalytics(req, res, next) {
  try {
    const date = (req.query.date || getHostelDateString()).trim();
    if (!isValidDateString(date)) {
      return res.status(400).json({ error: "Query parameter 'date' must be YYYY-MM-DD." });
    }

    // 1. Total active students
    const totalRes = await db.query(
      `SELECT COUNT(*)::int AS total_students
       FROM users
       WHERE role = 'student' AND is_active = TRUE`
    );
    const totalStudents = totalRes.rows[0]?.total_students || 0;

    // 2. Today's attendance breakdown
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

    const optOutMap = {};
    for (const row of optOutRes.rows) {
      optOutMap[row.meal_type] = row.opted_out_count;
    }

    const todayAttendance = {};
    for (const meal of MEAL_TYPES) {
      const optedOut = optOutMap[meal] || 0;
      todayAttendance[meal] = {
        expected: totalStudents,
        optedOut,
        attended: Math.max(0, totalStudents - optedOut)
      };
    }

    // 3. Weekly satisfaction rate & week-over-week delta
    const satRes = await db.query(
      `SELECT
         ROUND(AVG(CASE WHEN rating_date >= ($1::date - INTERVAL '6 days') THEN average_score END), 2) AS current_week_avg,
         ROUND(AVG(CASE WHEN rating_date >= ($1::date - INTERVAL '13 days') AND rating_date < ($1::date - INTERVAL '6 days') THEN average_score END), 2) AS prev_week_avg,
         ROUND(AVG(average_score), 2) AS all_time_avg,
         COUNT(*)::int AS total_ratings
       FROM meal_ratings`,
      [date]
    );
    const satRow = satRes.rows[0] || {};
    const currentAvg = satRow.current_week_avg !== null ? Number(satRow.current_week_avg) : null;
    const prevAvg = satRow.prev_week_avg !== null ? Number(satRow.prev_week_avg) : null;
    const allTimeAvg = satRow.all_time_avg !== null ? Number(satRow.all_time_avg) : 0;
    const weeklySatisfactionRate = currentAvg !== null ? currentAvg : allTimeAvg;
    const satisfactionDelta =
      currentAvg !== null && prevAvg !== null ? Number((currentAvg - prevAvg).toFixed(2)) : null;

    // 4. Open grievances & polls summary
    const grievanceRes = await db.query(
      `SELECT COUNT(*)::int AS open_grievances
       FROM grievances
       WHERE status IN ('Open', 'In Progress')`
    );
    const openGrievances = grievanceRes.rows[0]?.open_grievances || 0;

    const pollRes = await db.query(
      `SELECT
         (SELECT COUNT(*)::int FROM polls WHERE is_active = TRUE AND expires_at > NOW()) AS active_polls,
         (SELECT COUNT(*)::int FROM poll_votes) AS total_poll_votes`
    );
    const activePollsCount = pollRes.rows[0]?.active_polls || 0;
    const totalPollVotes = pollRes.rows[0]?.total_poll_votes || 0;

    // 5. Daily rating trends over the last 7 days
    const trendsRes = await db.query(
      `WITH days AS (
         SELECT generate_series(($1::date - INTERVAL '6 days')::date, $1::date, INTERVAL '1 day')::date AS d
       )
       SELECT
         TO_CHAR(days.d, 'YYYY-MM-DD') AS date,
         TO_CHAR(days.d, 'Dy') AS day,
         ROUND(AVG(mr.average_score), 2) AS rating,
         COUNT(mr.id)::int AS rating_count
       FROM days
       LEFT JOIN meal_ratings mr ON mr.rating_date = days.d
       GROUP BY days.d
       ORDER BY days.d ASC`,
      [date]
    );

    const dailyRatingTrends = trendsRes.rows.map((r) => ({
      date: r.date,
      day: r.day,
      rating: r.rating !== null ? Number(r.rating) : null,
      count: r.rating_count
    }));

    // 6. Dish sentiment & leaderboards calculated from real ratings
    const topDishesRes = await db.query(
      `SELECT
         dish_summary AS name,
         INITCAP(MAX(meal_type)) AS category,
         ROUND(AVG(average_score), 2) AS rating,
         COUNT(*)::int AS votes
       FROM meal_ratings
       GROUP BY dish_summary
       ORDER BY AVG(average_score) DESC, COUNT(*) DESC
       LIMIT 5`
    );

    const lowDishesRes = await db.query(
      `SELECT
         dish_summary AS name,
         INITCAP(MAX(meal_type)) AS category,
         ROUND(AVG(average_score), 2) AS rating,
         COUNT(*)::int AS votes,
         COALESCE(
           MAX(NULLIF(TRIM(comment), '')),
           'Lower average score across recent student ratings'
         ) AS reason
       FROM meal_ratings
       GROUP BY dish_summary
       HAVING AVG(average_score) < 4.2
       ORDER BY AVG(average_score) ASC, COUNT(*) DESC
       LIMIT 5`
    );

    return res.json({
      date,
      totalStudents,
      weeklySatisfactionRate,
      satisfactionDelta,
      totalRatings: satRow.total_ratings || 0,
      openGrievances,
      activePollsCount,
      totalPollVotes,
      todayAttendance,
      dailyRatingTrends,
      dishPerformance: {
        topLoved: topDishesRes.rows.map((r) => ({
          name: r.name,
          category: r.category,
          rating: Number(r.rating),
          votes: r.votes
        })),
        needsImprovement: lowDishesRes.rows.map((r) => ({
          name: r.name,
          category: r.category,
          rating: Number(r.rating),
          votes: r.votes,
          reason: r.reason
        }))
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getAdminAnalytics
};
