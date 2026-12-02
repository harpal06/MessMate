const env = require("../config/env");

function errorHandler(err, req, res, _next) {
  // Handle PostgreSQL constraint & syntax errors safely
  if (err && err.code) {
    if (err.code === "23505") {
      return res.status(409).json({
        error: "A conflicting record already exists.",
        code: "CONFLICT"
      });
    }
    if (err.code === "23503") {
      return res.status(400).json({
        error: "Referenced record does not exist.",
        code: "INVALID_REFERENCE"
      });
    }
    if (err.code === "22P02" || err.code === "23514") {
      return res.status(400).json({
        error: "Submitted data violated input constraints.",
        code: "INVALID_INPUT"
      });
    }
  }

  const statusCode = err.statusCode || 500;
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);

  res.status(statusCode).json({
    error: statusCode >= 500 && env.isProduction
      ? "Internal server error. Please try again later."
      : err.message || "An unexpected error occurred."
  });
}

module.exports = errorHandler;
