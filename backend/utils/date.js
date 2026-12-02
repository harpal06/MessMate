const env = require("../config/env");

const MEAL_TIMINGS = {
  breakfast: { label: "Breakfast", window: "08:30 AM - 10:00 AM", startMin: 8 * 60 + 30, endMin: 10 * 60 },
  lunch: { label: "Lunch", window: "12:30 PM - 02:00 PM", startMin: 12 * 60 + 30, endMin: 14 * 60 },
  snacks: { label: "Evening Snacks", window: "05:30 PM - 06:30 PM", startMin: 17 * 60 + 30, endMin: 18 * 60 + 30 },
  dinner: { label: "Dinner", window: "07:45 PM - 09:30 PM", startMin: 19 * 60 + 45, endMin: 21 * 60 + 30 }
};

/**
 * Returns YYYY-MM-DD in the configured hostel timezone.
 */
function getHostelDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: env.hostelTimezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(date);
}

/**
 * Returns full weekday name (e.g. "Monday") in the configured hostel timezone.
 */
function getHostelDayName(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: env.hostelTimezone,
    weekday: "long"
  }).format(date);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
function isValidDateString(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

/**
 * Returns day-of-week name for a YYYY-MM-DD string.
 */
function getDayNameFromDateString(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[dt.getUTCDay()];
}

module.exports = {
  MEAL_TIMINGS,
  getHostelDateString,
  getHostelDayName,
  isValidDateString,
  getDayNameFromDateString
};
