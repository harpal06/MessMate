const db = require("../config/db");
const { MEAL_TIMINGS, getHostelDateString, getHostelDayName } = require("../utils/date");
const { DAYS_OF_WEEK, validateMenuUpdateInput } = require("../utils/validators");

async function getWeeklyMenu(req, res, next) {
  try {
    const result = await db.query(
      `SELECT day_of_week, meal_type, items, special_tag, updated_at
       FROM weekly_menu`
    );

    const weeklyMenu = {};
    for (const day of DAYS_OF_WEEK) {
      weeklyMenu[day] = {
        breakfast: { items: [], specialTag: null },
        lunch: { items: [], specialTag: null },
        snacks: { items: [], specialTag: null },
        dinner: { items: [], specialTag: null }
      };
    }

    for (const row of result.rows) {
      if (weeklyMenu[row.day_of_week] && weeklyMenu[row.day_of_week][row.meal_type]) {
        weeklyMenu[row.day_of_week][row.meal_type] = {
          items: Array.isArray(row.items) ? row.items : [],
          specialTag: row.special_tag || null,
          updatedAt: row.updated_at
        };
      }
    }

    return res.json({ weeklyMenu, timings: MEAL_TIMINGS });
  } catch (err) {
    return next(err);
  }
}

async function getTodayMenu(req, res, next) {
  try {
    const date = getHostelDateString();
    const dayOfWeek = getHostelDayName();

    const result = await db.query(
      `SELECT meal_type, items, special_tag, updated_at
       FROM weekly_menu
       WHERE day_of_week = $1`,
      [dayOfWeek]
    );

    const meals = {
      breakfast: { items: [], specialTag: null },
      lunch: { items: [], specialTag: null },
      snacks: { items: [], specialTag: null },
      dinner: { items: [], specialTag: null }
    };

    for (const row of result.rows) {
      meals[row.meal_type] = {
        items: Array.isArray(row.items) ? row.items : [],
        specialTag: row.special_tag || null,
        updatedAt: row.updated_at
      };
    }

    return res.json({ date, dayOfWeek, meals, timings: MEAL_TIMINGS });
  } catch (err) {
    return next(err);
  }
}

async function updateMenuSlot(req, res, next) {
  try {
    const check = validateMenuUpdateInput(req.params, req.body);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const { day, mealType, items, specialTag } = check.value;

    const result = await db.query(
      `INSERT INTO weekly_menu (day_of_week, meal_type, items, special_tag, updated_at)
       VALUES ($1, $2, $3::jsonb, $4, NOW())
       ON CONFLICT (day_of_week, meal_type)
       DO UPDATE SET
         items = EXCLUDED.items,
         special_tag = EXCLUDED.special_tag,
         updated_at = NOW()
       RETURNING day_of_week, meal_type, items, special_tag, updated_at`,
      [day, mealType, JSON.stringify(items), specialTag]
    );

    const row = result.rows[0];
    return res.json({
      day: row.day_of_week,
      mealType: row.meal_type,
      items: row.items,
      specialTag: row.special_tag,
      updatedAt: row.updated_at
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWeeklyMenu,
  getTodayMenu,
  updateMenuSlot
};
