import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const MIGRATIONS_DIR = process.env.MIGRATIONS_DIR || path.resolve(here, "../../../database/migrations");

// Runs every .sql file of the folder once, in file name order, and records it in schema_migrations.
export async function runMigrations(dir = MIGRATIONS_DIR, log = console.log) {
  await db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    filename text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )`);
  const done = new Set((await db.query("SELECT filename FROM schema_migrations")).rows.map((r) => r.filename));
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  let applied = 0;
  for (const file of files) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), "utf8");
    await db.tx(async (t) => {
      await t.exec(sql);
      await t.query("INSERT INTO schema_migrations (filename) VALUES ($1)", [file]);
    });
    log(`Applied migration ${file}`);
    applied += 1;
  }
  if (applied === 0) log("Database is up to date. No new migrations.");
  return applied;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runMigrations()
    .then(() => db.close())
    .catch(async (err) => {
      console.error("Migration failed:", err.message);
      await db.close().catch(() => {});
      process.exit(1);
    });
}
