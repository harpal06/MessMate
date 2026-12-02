/**
 * MessMate Frontend Helpers & Non-Sensitive UI Defaults
 * (All accounts, menus, attendance, ratings, polls, grievances, and analytics
 *  are fetched from the PostgreSQL-backed REST API.)
 */

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const DEFAULT_MEAL_TIMINGS = {
  breakfast: { label: "Breakfast", window: "08:30 AM - 10:00 AM", startMin: 510, endMin: 600 },
  lunch: { label: "Lunch", window: "12:30 PM - 02:00 PM", startMin: 750, endMin: 840 },
  snacks: { label: "Evening Snacks", window: "05:30 PM - 06:30 PM", startMin: 1050, endMin: 1110 },
  dinner: { label: "Dinner", window: "07:45 PM - 09:30 PM", startMin: 1185, endMin: 1290 }
};

window.MessHelpers = {
  getLocalDateString,
  escapeHtml,
  DEFAULT_MEAL_TIMINGS
};
