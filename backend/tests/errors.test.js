import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setup, teardown, createUser, setDbFailure } from "./helpers.js";

let api, user;
before(async () => {
  api = await setup();
  user = await createUser(api, "Error Tester", "errors@example.com");
});
after(teardown);

test("an unknown route returns the standard error format", async () => {
  const res = await api.get("/api/v1/does-not-exist");
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, "NOT_FOUND");
  assert.ok(res.body.error.message);
});

test("every error has code and message and never a stack trace", async () => {
  const res = await api.post("/api/v1/auth/login").send({});
  assert.equal(res.status, 400);
  assert.ok(res.body.error.code && res.body.error.message);
  assert.ok(!JSON.stringify(res.body).includes("node_modules"));
});

test("a database failure gives a clean 500 and the server keeps running", async () => {
  const restore = setDbFailure();
  try {
    const res = await api.get("/api/v1/users/me").set("Authorization", user.auth);
    assert.equal(res.status, 500);
    assert.equal(res.body.error.code, "INTERNAL_ERROR");
    assert.ok(!JSON.stringify(res.body).includes("simulated"), "internal details are not sent to the client");
    const health = await api.get("/api/v1/health");
    assert.equal(health.status, 503);
    assert.equal(health.body.status, "degraded");
  } finally {
    restore();
  }
  assert.equal((await api.get("/api/v1/users/me").set("Authorization", user.auth)).status, 200, "works again after the database is back");
});

test("security headers are set and the framework name is hidden", async () => {
  const res = await api.get("/api/v1/health");
  assert.equal(res.headers["x-powered-by"], undefined);
  assert.equal(res.headers["x-content-type-options"], "nosniff");
});
