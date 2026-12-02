const { Pool } = require("pg");
const env = require("./env");

const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});

pool.on("error", (err) => {
  console.error("Unexpected PostgreSQL pool error:", err.message);
});

/**
 * Execute a parameterized SQL query against the pool.
 */
async function query(text, params = []) {
  return pool.query(text, params);
}

/**
 * Acquire a dedicated client from the pool (useful for multi-step transactions).
 */
async function getClient() {
  return pool.connect();
}

module.exports = {
  pool,
  query,
  getClient
};
