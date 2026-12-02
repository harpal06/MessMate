const { isValidDateString, getHostelDateString } = require("./date");

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MEAL_TYPES = ["breakfast", "lunch", "snacks", "dinner"];
const ATTENDANCE_STATUSES = ["attending", "opted_out"];
const PRIORITIES = ["Low", "Medium", "High"];
const GRIEVANCE_STATUSES = ["Open", "In Progress", "Resolved"];

function nonEmptyString(val, maxLen = 500) {
  if (typeof val !== "string") return "";
  return val.trim().slice(0, maxLen);
}

function validateLoginInput(body = {}) {
  const identifier = nonEmptyString(body.username, 100);
  const password = typeof body.password === "string" ? body.password : "";
  const role = nonEmptyString(body.role, 20);

  if (!identifier || !password) {
    return { valid: false, error: "Username/roll number and password are required." };
  }
  if (role && !["student", "admin"].includes(role)) {
    return { valid: false, error: "Role must be either 'student' or 'admin'." };
  }
  return { valid: true, value: { identifier, password, role: role || null } };
}

function validateCreateStudentInput(body = {}) {
  const username = nonEmptyString(body.username, 50).toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = nonEmptyString(body.fullName, 100);
  const rollNumber = nonEmptyString(body.rollNumber, 20).toUpperCase();
  const email = nonEmptyString(body.email, 120).toLowerCase();
  const roomNumber = nonEmptyString(body.roomNumber, 20);

  if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
    return {
      valid: false,
      error: "Username must be 3-50 characters using letters, numbers, dots, underscores, or hyphens."
    };
  }
  if (password.length < 6 || password.length > 100) {
    return { valid: false, error: "Password must be between 6 and 100 characters." };
  }
  if (!fullName || fullName.length < 2) {
    return { valid: false, error: "Full name is required." };
  }
  if (!rollNumber || rollNumber.length < 2) {
    return { valid: false, error: "Roll number is required." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: "A valid email address is required." };
  }
  if (!roomNumber) {
    return { valid: false, error: "Room number is required." };
  }

  return {
    valid: true,
    value: { username, password, fullName, rollNumber, email, roomNumber }
  };
}

function validateMenuUpdateInput(params = {}, body = {}) {
  const day = nonEmptyString(params.day, 20);
  const mealType = nonEmptyString(params.mealType, 20).toLowerCase();

  if (!DAYS_OF_WEEK.includes(day)) {
    return { valid: false, error: "Invalid day of week." };
  }
  if (!MEAL_TYPES.includes(mealType)) {
    return { valid: false, error: "Invalid meal type." };
  }
  if (!Array.isArray(body.items)) {
    return { valid: false, error: "Menu items must be an array of dish names." };
  }

  const items = body.items
    .map((item) => nonEmptyString(String(item || ""), 120))
    .filter(Boolean);

  if (items.length === 0 || items.length > 30) {
    return { valid: false, error: "Provide between 1 and 30 menu items." };
  }

  const specialTag = body.specialTag ? nonEmptyString(String(body.specialTag), 50) : null;

  return { valid: true, value: { day, mealType, items, specialTag } };
}

function validateAttendanceInput(body = {}) {
  const mealDate = nonEmptyString(body.date || getHostelDateString(), 10);
  const mealType = nonEmptyString(body.mealType, 20).toLowerCase();
  const status = nonEmptyString(body.status, 20);

  if (!isValidDateString(mealDate)) {
    return { valid: false, error: "Date must be a valid YYYY-MM-DD date." };
  }

  const today = getHostelDateString();
  if (mealDate < today) {
    return {
      valid: false,
      error: "Past meal attendance cannot be modified. You can declare attendance for today or upcoming dates."
    };
  }

  if (!MEAL_TYPES.includes(mealType)) {
    return { valid: false, error: "Meal type must be breakfast, lunch, snacks, or dinner." };
  }
  if (!ATTENDANCE_STATUSES.includes(status)) {
    return { valid: false, error: "Status must be 'attending' or 'opted_out'." };
  }

  return { valid: true, value: { mealDate, mealType, status } };
}

function validateScore(val) {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 1 || num > 5) return null;
  return Math.round(num * 10) / 10;
}

function validateRatingInput(body = {}) {
  const ratingDate = nonEmptyString(body.date || getHostelDateString(), 10);
  const mealType = nonEmptyString(body.mealType, 20).toLowerCase();
  const comment = body.comment ? nonEmptyString(String(body.comment), 1000) : "";

  if (!isValidDateString(ratingDate)) {
    return { valid: false, error: "Rating date must be a valid YYYY-MM-DD date." };
  }
  const today = getHostelDateString();
  if (ratingDate > today) {
    return { valid: false, error: "Cannot rate a future meal." };
  }
  if (!MEAL_TYPES.includes(mealType)) {
    return { valid: false, error: "Meal type must be breakfast, lunch, snacks, or dinner." };
  }

  const scores = body.scores || {};
  const taste = validateScore(scores.taste);
  const hygiene = validateScore(scores.hygiene);
  const quantity = validateScore(scores.quantity);
  const service = validateScore(scores.service);

  if ([taste, hygiene, quantity, service].some((s) => s === null)) {
    return { valid: false, error: "All 4 rating scores (taste, hygiene, quantity, service) must be between 1 and 5." };
  }

  const dishSummary = body.dishSummary ? nonEmptyString(String(body.dishSummary), 200) : "";

  return {
    valid: true,
    value: {
      ratingDate,
      mealType,
      dishSummary,
      scores: { taste, hygiene, quantity, service },
      comment
    }
  };
}

function validateCreatePollInput(body = {}) {
  const title = nonEmptyString(body.title, 200);
  const description = nonEmptyString(body.description, 1000);
  const category = nonEmptyString(body.category || "Special Menu", 50);

  if (!title || title.length < 3) {
    return { valid: false, error: "Poll title must be at least 3 characters." };
  }
  if (!description || description.length < 5) {
    return { valid: false, error: "Poll description must be at least 5 characters." };
  }
  if (!Array.isArray(body.options)) {
    return { valid: false, error: "Poll options must be an array." };
  }

  const uniqueOptions = [];
  const seen = new Set();
  for (const rawOpt of body.options) {
    const clean = nonEmptyString(String(rawOpt || ""), 200);
    if (clean && !seen.has(clean.toLowerCase())) {
      seen.add(clean.toLowerCase());
      uniqueOptions.push(clean);
    }
  }

  if (uniqueOptions.length < 2 || uniqueOptions.length > 10) {
    return { valid: false, error: "Provide between 2 and 10 distinct poll options." };
  }

  let expiresAt;
  if (body.expiresAt) {
    const parsed = new Date(body.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      return { valid: false, error: "Invalid poll expiration date." };
    }
    if (parsed.getTime() <= Date.now()) {
      return { valid: false, error: "Poll expiration date must be in the future." };
    }
    expiresAt = parsed.toISOString();
  } else {
    expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  }

  return {
    valid: true,
    value: { title, description, category, options: uniqueOptions, expiresAt }
  };
}

function validateCreateFeedbackInput(body = {}) {
  const category = nonEmptyString(body.category, 50);
  const priority = nonEmptyString(body.priority || "Medium", 20);
  const subject = nonEmptyString(body.subject, 200);
  const message = nonEmptyString(body.message, 2000);

  if (!category) {
    return { valid: false, error: "Category is required." };
  }
  if (!PRIORITIES.includes(priority)) {
    return { valid: false, error: "Priority must be Low, Medium, or High." };
  }
  if (!subject || subject.length < 3) {
    return { valid: false, error: "Subject must be at least 3 characters." };
  }
  if (!message || message.length < 5) {
    return { valid: false, error: "Detailed description must be at least 5 characters." };
  }

  return { valid: true, value: { category, priority, subject, message } };
}

function validateUpdateFeedbackInput(body = {}) {
  const status = body.status !== undefined ? nonEmptyString(body.status, 20) : null;
  const adminResponse =
    body.adminResponse !== undefined && body.adminResponse !== null
      ? nonEmptyString(String(body.adminResponse), 2000)
      : undefined;

  if (status && !GRIEVANCE_STATUSES.includes(status)) {
    return { valid: false, error: "Status must be Open, In Progress, or Resolved." };
  }
  if (!status && adminResponse === undefined) {
    return { valid: false, error: "Provide status or adminResponse to update." };
  }

  return { valid: true, value: { status, adminResponse } };
}

module.exports = {
  DAYS_OF_WEEK,
  MEAL_TYPES,
  ATTENDANCE_STATUSES,
  PRIORITIES,
  GRIEVANCE_STATUSES,
  validateLoginInput,
  validateCreateStudentInput,
  validateMenuUpdateInput,
  validateAttendanceInput,
  validateRatingInput,
  validateCreatePollInput,
  validateCreateFeedbackInput,
  validateUpdateFeedbackInput
};
