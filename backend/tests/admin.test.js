import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setup, teardown, createUser, makeAdmin, db, PASSWORD } from "./helpers.js";

let api, admin, rahim, karim;
before(async () => {
  api = await setup();
  admin = await createUser(api, "Platform Admin", "admin@example.com");
  await makeAdmin("admin@example.com");
  rahim = await createUser(api, "Rahim Uddin", "rahim@example.com");
  karim = await createUser(api, "Karim Hossain", "karim@example.com");
  await api.post("/api/v1/documents").set("Authorization", rahim.auth).send({ domain: "policy", text: "A secret notice." });
});
after(teardown);

const A = () => ({ Authorization: admin.auth });

test("the admin user list has no passwords and supports search, filters and paging", async () => {
  const all = await api.get("/api/v1/admin/users").set(A());
  assert.equal(all.status, 200);
  assert.equal(all.body.total, 3);
  assert.deepEqual(Object.keys(all.body.items[0]).sort(), ["email", "id", "is_active", "name", "role"]);

  assert.equal((await api.get("/api/v1/admin/users?search=rahim").set(A())).body.total, 1);
  assert.equal((await api.get("/api/v1/admin/users?role=admin").set(A())).body.total, 1);
  assert.equal((await api.get("/api/v1/admin/users?status=deactivated").set(A())).body.total, 0);
  const p = await api.get("/api/v1/admin/users?limit=2&page=2").set(A());
  assert.equal(p.body.items.length, 1);
});

test("deactivating a user blocks login and old tokens at once", async () => {
  const res = await api.patch(`/api/v1/admin/users/${karim.id}`).set(A()).send({ is_active: false });
  assert.equal(res.status, 200);
  assert.equal(res.body.is_active, false);

  const login = await api.post("/api/v1/auth/login").send({ email: "karim@example.com", password: PASSWORD });
  assert.equal(login.status, 403);
  assert.equal(login.body.error.code, "ACCOUNT_DEACTIVATED");
  const old = await api.get("/api/v1/users/me").set("Authorization", karim.auth);
  assert.equal(old.status, 403);

  assert.equal((await api.get("/api/v1/admin/users?status=deactivated").set(A())).body.total, 1);
});

test("reactivating a user restores access", async () => {
  const res = await api.patch(`/api/v1/admin/users/${karim.id}`).set(A()).send({ is_active: true });
  assert.equal(res.body.is_active, true);
  assert.equal((await api.post("/api/v1/auth/login").send({ email: "karim@example.com", password: PASSWORD })).status, 200);
});

test("the admin cannot deactivate their own account", async () => {
  const res = await api.patch(`/api/v1/admin/users/${admin.id}`).set(A()).send({ is_active: false });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "CANNOT_DEACTIVATE_SELF");
});

test("admin user update validates input and ids", async () => {
  assert.equal((await api.patch(`/api/v1/admin/users/${rahim.id}`).set(A()).send({ is_active: "no" })).status, 400);
  assert.equal((await api.patch(`/api/v1/admin/users/${rahim.id}`).set(A()).send({ role: "admin" })).status, 400);
  assert.equal((await api.patch("/api/v1/admin/users/00000000-0000-4000-8000-000000000999").set(A()).send({ is_active: false })).status, 404);
  assert.equal((await api.patch("/api/v1/admin/users/xyz").set(A()).send({ is_active: false })).status, 404);
});

test("normal users cannot use the admin endpoints", async () => {
  for (const [m, u] of [["get", "/api/v1/admin/users"], ["get", "/api/v1/admin/stats"], ["patch", `/api/v1/admin/users/${karim.id}`]]) {
    assert.equal((await api[m](u).set("Authorization", rahim.auth).send({ is_active: false })).status, 403, u);
  }
});

test("stats give totals and a daily series, numbers only", async () => {
  const res = await api.get("/api/v1/admin/stats").set(A());
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.totals, { users: 3, documents: 1, simplifications: 0, chat_messages: 0 });
  assert.equal(res.body.series.length, 30);
  const last = res.body.series.at(-1);
  assert.match(last.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(last.users, 3);
  assert.equal(last.documents, 1);
  assert.ok(!JSON.stringify(res.body).includes("secret notice"), "no document text in admin data");
});

test("stats validate the date range", async () => {
  assert.equal((await api.get("/api/v1/admin/stats?from=2026-12-31&to=2026-01-01").set(A())).status, 400);
  assert.equal((await api.get("/api/v1/admin/stats?from=2020-01-01&to=2026-01-01").set(A())).status, 400);
  assert.equal((await api.get("/api/v1/admin/stats?from=yesterday").set(A())).status, 400);
  const ok = await api.get("/api/v1/admin/stats?from=2026-11-01&to=2026-11-03").set(A());
  assert.equal(ok.body.series.length, 3);
});

test("the database schema keeps its promises (constraints)", async () => {
  await assert.rejects(db.query("INSERT INTO feedback (user_id, rating) VALUES ($1, 1)", [rahim.id]), /feedback_one_target/);
  await assert.rejects(db.query("INSERT INTO documents (user_id, title, source_type, domain, page_count) VALUES ($1, 't', 'text', 'policy', -1)", [rahim.id]), /page_count|check/i);
  const names = (await db.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1")).rows.map((r) => r.table_name);
  for (const t of ["users", "documents", "document_pages", "simplifications", "chat_messages", "feedback", "share_links"]) assert.ok(names.includes(t), `table ${t}`);
});
