const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const env = require("./config/env");
const db = require("./config/db");
const { MEAL_TIMINGS, getHostelDateString, getHostelDayName } = require("./utils/date");
const { apiLimiter } = require("./middleware/rateLimiter");
const errorHandler = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const menuRoutes = require("./routes/menuRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const ratingRoutes = require("./routes/ratingRoutes");
const pollRoutes = require("./routes/pollRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");

const app = express();

// Trust first proxy when deployed behind Render / Railway / Nginx
if (env.isProduction) {
  app.set("trust proxy", 1);
}

// Security HTTP headers
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.tailwindcss.com", "https://cdn.jsdelivr.net"],
        scriptSrcAttr: ["'unsafe-inline'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:"],
        connectSrc: ["'self'"]
      }
    }
  })
);

// Strict CORS allowlist
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      const err = new Error("Not allowed by CORS policy.");
      err.statusCode = 403;
      return callback(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// Parse JSON request bodies with size limit
app.use(express.json({ limit: "100kb" }));

// Safe request logging (never logs passwords, tokens, or Authorization headers)
app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    if (env.nodeEnv !== "test") {
      const durationMs = Date.now() - start;
      console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs}ms)`);
    }
  });
  next();
});

app.use("/api", apiLimiter);

// Health check & public hostel metadata
app.get("/api/health", async (_req, res, next) => {
  try {
    await db.query("SELECT 1");
    return res.json({ status: "ok", database: "connected" });
  } catch (err) {
    return next(err);
  }
});

app.get("/api/meta", async (_req, res, next) => {
  try {
    const countRes = await db.query(
      "SELECT COUNT(*)::int AS total_students FROM users WHERE role = 'student' AND is_active = TRUE"
    );
    return res.json({
      hostelName: env.hostelName,
      totalStudents: countRes.rows[0]?.total_students || 0,
      todayDate: getHostelDateString(),
      todayDay: getHostelDayName(),
      timings: MEAL_TIMINGS
    });
  } catch (err) {
    return next(err);
  }
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/ratings", ratingRoutes);
app.use("/api/polls", pollRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/analytics", analyticsRoutes);

// 404 for unknown API endpoints
app.use("/api/*", (_req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// Serve only the public frontend assets for convenient local full-stack launch
const frontendRoot = path.resolve(__dirname, "..");
app.use("/css", express.static(path.join(frontendRoot, "css")));
app.use("/js", express.static(path.join(frontendRoot, "js")));
app.get("/", (_req, res) => {
  res.sendFile(path.join(frontendRoot, "index.html"));
});
app.get("/index.html", (_req, res) => {
  res.sendFile(path.join(frontendRoot, "index.html"));
});

// Centralized error handler
app.use(errorHandler);

if (require.main === module) {
  app.listen(env.port, () => {
    console.log(`MessMate backend listening on port ${env.port} (${env.nodeEnv})`);
  });
}

module.exports = { app };
