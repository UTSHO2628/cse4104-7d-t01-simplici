// Test setup: an in-memory PostgreSQL (PGlite) with the real migration, so no server is needed.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-for-automated-tests-only";
process.env.RATE_LIMIT_ENABLED = "false";
process.env.BCRYPT_ROUNDS = "4";
process.env.STORAGE_DRIVER = "local";
process.env.LOCAL_UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "simplici-test-"));
process.env.MAX_FILE_MB = "1";
process.env.MAX_PAGES = "5";
process.env.MAX_TEXT_CHARS = "2000";
delete process.env.DATABASE_URL;

const { PGlite } = await import("@electric-sql/pglite");
const { setDb, db } = await import("../src/db/index.js");
const { runMigrations } = await import("../src/db/migrate.js");
const { createApp } = await import("../src/app.js");
const { default: request } = await import("supertest");
const { PDFDocument } = await import("pdf-lib");

const wrap = (c) => ({
  query: async (text, params) => {
    const r = await c.query(text, params);
    return { rows: r.rows, rowCount: r.affectedRows ?? r.rows.length };
  },
  exec: (sql) => c.exec(sql),
});

export async function setup() {
  const pg = new PGlite();
  setDb({ ...wrap(pg), tx: (fn) => pg.transaction((t) => fn(wrap(t))), close: () => pg.close() });
  await runMigrations(undefined, () => {});
  return request(createApp());
}

export async function teardown() {
  await db.close();
  fs.rmSync(process.env.LOCAL_UPLOAD_DIR, { recursive: true, force: true });
}

export const PASSWORD = "Password@123";

// Registers a user, logs in and returns { id, email, token, auth } where auth is the Authorization header value.
export async function createUser(api, name, email, password = PASSWORD) {
  const reg = await api.post("/api/v1/auth/register").send({ name, email, password });
  if (reg.status !== 201) throw new Error(`register failed: ${reg.status} ${JSON.stringify(reg.body)}`);
  const login = await api.post("/api/v1/auth/login").send({ email, password });
  return { id: reg.body.id, email, token: login.body.token, auth: `Bearer ${login.body.token}` };
}

export async function makeAdmin(email) {
  await db.query("UPDATE users SET role = 'admin' WHERE lower(email) = lower($1)", [email]);
}

export async function pdfBuffer(pages) {
  const pdf = await PDFDocument.create();
  for (let i = 0; i < pages; i++) pdf.addPage();
  return Buffer.from(await pdf.save());
}

// A valid 1x1 PNG image.
export const PNG_1X1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// Makes every database call fail, to test the error handling. Returns a function that restores the database.
export function setDbFailure() {
  const original = { query: db.query, exec: db.exec, tx: db.tx };
  const fail = async () => { throw new Error("simulated database failure"); };
  db.query = fail; db.exec = fail; db.tx = fail;
  return () => Object.assign(db, original);
}

export { db };
