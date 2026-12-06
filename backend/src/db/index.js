import pg from "pg";
import { config } from "../config/env.js";

// The rest of the code only uses db.query, db.exec and db.tx, so a test database can replace the pool.
let impl = null;

function createPool() {
  if (!config.DATABASE_URL) throw new Error("DATABASE_URL is not set. Copy .env.example to .env and fill it in.");
  const pool = new pg.Pool({
    connectionString: config.DATABASE_URL,
    ssl: config.DATABASE_SSL ? { rejectUnauthorized: false } : undefined,
    max: 10,
    idleTimeoutMillis: 30000,
  });
  pool.on("error", (err) => console.error("Unexpected database pool error:", err.message));
  return {
    query: (text, params) => pool.query(text, params),
    exec: (sql) => pool.query(sql),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await fn({ query: (t, p) => client.query(t, p), exec: (s) => client.query(s) });
        await client.query("COMMIT");
        return result;
      } catch (err) {
        await client.query("ROLLBACK").catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

const get = () => (impl ??= createPool());

export const db = {
  query: (text, params) => get().query(text, params),
  exec: (sql) => get().exec(sql),
  tx: (fn) => get().tx(fn),
  close: async () => { if (impl) { await impl.close(); impl = null; } },
};

export function setDb(custom) {
  impl = custom;
}
