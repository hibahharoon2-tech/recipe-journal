// Load .env variables so process.env.DATABASE_URL is available
require('dotenv').config();
const { Pool } = require('pg');

// We use a Pool instead of a single Client so multiple HTTP requests
// can reuse open database connections instead of reconnecting every time.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Render's PostgreSQL requires SSL in production, while local Postgres usually doesn't.
  ssl:
    process.env.NODE_ENV === 'production'
      ? { rejectUnauthorized: false }
      : false,
});

// Export a tiny helper function so controllers can run parameterized queries
// like: db.query('SELECT * FROM users WHERE id = $1', [id])
module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};