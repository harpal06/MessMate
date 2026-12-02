const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const NODE_ENV = process.env.NODE_ENV || "development";
const IS_PRODUCTION = NODE_ENV === "production";

if (IS_PRODUCTION && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error("FATAL: JWT_SECRET must be set (at least 32 chars) in production.");
}

if (IS_PRODUCTION && !process.env.DATABASE_URL) {
  throw new Error("FATAL: DATABASE_URL must be set in production.");
}

const corsOrigins = (process.env.CORS_ORIGINS || "http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000,http://localhost:5000")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  nodeEnv: NODE_ENV,
  isProduction: IS_PRODUCTION,
  port: Number(process.env.PORT) || 5000,
  hostelName: process.env.HOSTEL_NAME || "Hostel-6",
  hostelTimezone: process.env.HOSTEL_TIMEZONE || "Asia/Kolkata",
  databaseUrl: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/messmate",
  dbSsl: String(process.env.DB_SSL || "false").toLowerCase() === "true",
  jwtSecret: process.env.JWT_SECRET || "dev_only_messmate_secret_change_before_production_deployment",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "12h",
  corsOrigins
};
