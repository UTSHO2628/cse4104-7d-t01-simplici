import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setup, teardown, createUser, makeAdmin, db, PASSWORD } from "./helpers.js";

let api;
before(async () => { api = await setup(); });
after(teardown);

test("health check reports the API and the database", async () => {
  const res = await api.get("/api/v1/health");
  assert.equal(res.status, 200);
  assert.equal(res.body.status, "ok");
  assert.equal(res.body.database, "up");
});

test("register creates a user and never returns the password hash", async () => {
  const res = await api.post("/api/v1/auth/register").send({ name: "Rahim Uddin", email: "Rahim@Example.com", password: PASSWORD });
  assert.equal(res.status, 201);
  assert.equal(res.body.email, "rahim@example.com", "email is stored in lower case");
  assert.equal(res.body.role, "user");
  assert.equal(res.body.password_hash, undefined);
  assert.equal(res.body.password, undefined);
});

test("the password is stored as a bcrypt hash", async () => {
  const { rows } = await db.query("SELECT password_hash FROM users WHERE email = 'rahim@example.com'");
  assert.match(rows[0].password_hash, /^\$2[aby]\$\d{2}\$/);
  assert.notEqual(rows[0].password_hash, PASSWORD);
});

test("register rejects invalid input with a clear error", async () => {
  const cases = [
    [{ name: "A", email: "a@b.com", password: PASSWORD }, "name"],
    [{ name: "Valid Name", email: "not-an-email", password: PASSWORD }, "email"],
    [{ name: "Valid Name", email: "x@y.com", password: "short" }, "password"],
    [{ name: "Valid Name", email: "x@y.com" }, "password"],
    [{}, "name"],
  ];
  for (const [body, field] of cases) {
    const res = await api.post("/api/v1/auth/register").send(body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
    assert.ok(res.body.error.details.some((d) => d.field === field), `expected an error for ${field}`);
  }
});

test("register rejects a duplicate email, ignoring letter case", async () => {
  const res = await api.post("/api/v1/auth/register").send({ name: "Someone Else", email: "RAHIM@example.COM", password: PASSWORD });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "EMAIL_EXISTS");
});

test("a client cannot choose its own role", async () => {
  const res = await api.post("/api/v1/auth/register").send({ name: "Sneaky User", email: "sneaky@example.com", password: PASSWORD, role: "admin" });
  assert.equal(res.status, 201);
  assert.equal(res.body.role, "user");
});

test("login returns a JWT and the user", async () => {
  const res = await api.post("/api/v1/auth/login").send({ email: "rahim@example.com", password: PASSWORD });
  assert.equal(res.status, 200);
  assert.equal(res.body.token_type, "Bearer");
  assert.ok(res.body.token.split(".").length === 3);
  assert.ok(res.body.expires_in > 0);
  assert.equal(res.body.user.role, "user");
  assert.equal(res.body.user.password_hash, undefined);
  const { rows } = await db.query("SELECT last_login_at FROM users WHERE email = 'rahim@example.com'");
  assert.ok(rows[0].last_login_at, "last_login_at is set");
});

test("login gives the same error for a wrong password and an unknown email", async () => {
  const wrong = await api.post("/api/v1/auth/login").send({ email: "rahim@example.com", password: "WrongPass999" });
  const unknown = await api.post("/api/v1/auth/login").send({ email: "nobody@example.com", password: PASSWORD });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.error.code, "INVALID_CREDENTIALS");
  assert.deepEqual(wrong.body, unknown.body);
});

test("a deactivated account cannot log in", async () => {
  await createUser(api, "Karim Hossain", "karim@example.com");
  await db.query("UPDATE users SET is_active = false WHERE email = 'karim@example.com'");
  const res = await api.post("/api/v1/auth/login").send({ email: "karim@example.com", password: PASSWORD });
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "ACCOUNT_DEACTIVATED");
});

test("protected routes need a valid token", async () => {
  const none = await api.get("/api/v1/users/me");
  assert.equal(none.status, 401);
  const bad = await api.get("/api/v1/users/me").set("Authorization", "Bearer not.a.token");
  assert.equal(bad.status, 401);
  assert.equal(bad.body.error.code, "INVALID_TOKEN");
  const wrongScheme = await api.get("/api/v1/users/me").set("Authorization", "Basic abc");
  assert.equal(wrongScheme.status, 401);
});

test("logout accepts a valid token and rejects a missing one", async () => {
  const u = await createUser(api, "Mita Das", "mita@example.com");
  assert.equal((await api.post("/api/v1/auth/logout").set("Authorization", u.auth)).status, 204);
  assert.equal((await api.post("/api/v1/auth/logout")).status, 401);
});

test("admin routes are closed to normal users and open to admins", async () => {
  const u = await createUser(api, "Normal User", "normal@example.com");
  assert.equal((await api.get("/api/v1/admin/users").set("Authorization", u.auth)).status, 403);
  await makeAdmin("normal@example.com");
  assert.equal((await api.get("/api/v1/admin/users").set("Authorization", u.auth)).status, 200);
});
