const rateLimit = require("express-rate-limit");

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test" && process.env.ENABLE_RATE_LIMIT_TEST !== "true",
  message: {
    error: "Too many login attempts from this IP. Please try again after 15 minutes."
  }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 400,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === "test",
  message: {
    error: "Too many requests. Please slow down and try again shortly."
  }
});

module.exports = {
  authLimiter,
  apiLimiter
};
