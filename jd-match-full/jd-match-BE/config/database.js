const { Pool } = require('pg');
require('dotenv').config();

// PostgreSQL connection for resume data
const pgPool = new Pool({
  user: process.env.PG_USER || 'postgres',
  host: process.env.PG_HOST || 'localhost',
  database: process.env.PG_DATABASE || 'resume_matcher',
  password: process.env.PG_PASSWORD,
  port: process.env.PG_PORT || 5432,
  max: 20, // Maximum number of clients in the pool
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test the PostgreSQL connection
pgPool.query('SELECT NOW()', (err, res) => {
  if (err) {
    console.error('PostgreSQL connection error:', err);
  } else {
    console.log('PostgreSQL connection successful');
  }
});

module.exports = {
  pgPool,
  pg: {
    query: (text, params) => pgPool.query(text, params)
  }
};
