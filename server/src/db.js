const { Pool } = require('pg');
const config = require('./config');

let pool = new Pool({ connectionString: config.databaseUrl });

/** Replace the pool (used by tests to point at a test database). */
function setPool(connectionString) {
  pool = new Pool({ connectionString });
  return pool;
}

const query = (text, params) => pool.query(text, params);

/** Run fn(client) inside a transaction. */
async function tx(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

const close = () => pool.end();

module.exports = { query, tx, setPool, close };
