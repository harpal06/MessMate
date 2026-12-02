const crypto = require("crypto");
const db = require("../config/db");
const { getDayNameFromDateString } = require("../utils/date");
const { validateRatingInput } = require("../utils/validators");

async function submitRating(req, res, next) {
  try {
    const check = validateRatingInput(req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { ratingDate, mealType, scores, comment } = check.value;
    let { dishSummary } = check.value;

    if (!dishSummary) {
      const dayName = getDayNameFromDateString(ratingDate);
      const menuRes = await db.query(
        "SELECT items FROM weekly_menu WHERE day_of_week = $1 AND meal_type = $2",
        [dayName, mealType]
      );
      if (menuRes.rowCount > 0 && Array.isArray(menuRes.rows[0].items) && menuRes.rows[0].items.length > 0) {
        dishSummary = menuRes.rows[0].items.slice(0, 3).join(", ");
      } else {
        dishSummary = "Hostel Meal";
      }
    }

    const id = `RAT-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const insertRes = await db.query(
      `INSERT INTO meal_ratings (
         id, student_id, rating_date, meal_type, dish_summary,
         score_taste, score_hygiene, score_quantity, score_service, comment
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, rating_date, meal_type, dish_summary,
                 score_taste, score_hygiene, score_quantity, score_service,
                 average_score, comment, created_at`,
      [
        id,
        req.user.id,
        ratingDate,
        mealType,
        dishSummary,
        scores.taste,
        scores.hygiene,
        scores.quantity,
        scores.service,
        comment || null
      ]
    );

    const row = insertRes.rows[0];
    return res.status(201).json({
      rating: {
        id: row.id,
        date: ratingDate,
        mealType: row.meal_type,
        dishSummary: row.dish_summary,
        studentId: req.user.id,
        studentName: req.user.name,
        scores: {
          taste: Number(row.score_taste),
          hygiene: Number(row.score_hygiene),
          quantity: Number(row.score_quantity),
          service: Number(row.score_service)
        },
        average: Number(row.average_score),
        comment: row.comment || "",
        timestamp: row.created_at
      }
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        error: "You have already rated this meal for the selected date."
      });
    }
    return next(err);
  }
}

async function getRecentRatings(req, res, next) {
  try {
    const result = await db.query(
      `SELECT mr.id, mr.student_id, u.full_name AS student_name,
              TO_CHAR(mr.rating_date, 'YYYY-MM-DD') AS rating_date,
              mr.meal_type, mr.dish_summary,
              mr.score_taste, mr.score_hygiene, mr.score_quantity, mr.score_service,
              mr.average_score, mr.comment, mr.created_at
       FROM meal_ratings mr
       JOIN users u ON u.id = mr.student_id
       WHERE mr.created_at >= NOW() - INTERVAL '48 hours'
       ORDER BY mr.created_at DESC
       LIMIT 50`
    );

    const ratings = result.rows.map((row) => ({
      id: row.id,
      date: row.rating_date,
      mealType: row.meal_type,
      dishSummary: row.dish_summary,
      studentId: row.student_id,
      studentName: row.student_name,
      isMine: row.student_id === req.user.id,
      scores: {
        taste: Number(row.score_taste),
        hygiene: Number(row.score_hygiene),
        quantity: Number(row.score_quantity),
        service: Number(row.score_service)
      },
      average: Number(row.average_score),
      comment: row.comment || "",
      timestamp: row.created_at
    }));

    return res.json({ ratings });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  submitRating,
  getRecentRatings
};
