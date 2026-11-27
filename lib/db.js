import pg from "pg";

const { Pool } = pg;

const globalForDb = globalThis;

export const pool =
  globalForDb.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

export async function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {}
    throw err;
  } finally {
    client.release();
  }
}

export async function queryNotify(module, action, message, target_users = null, target_roles = null) {
  const payload = { module, action, message, target_users, target_roles };
  try {
    await pool.query("SELECT pg_notify('erp_sync', $1)", [JSON.stringify(payload)]);
  } catch (err) {
    console.error(`[db:notify] failed: ${err.message}`);
  }
}
