import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setup, teardown, createUser, makeAdmin, PASSWORD } from "./helpers.js";

let api, me;
before(async () => {
  api = await setup();
  me = await createUser(api, "Nusrat Jahan", "nusrat@example.com");
});
after(teardown);

test("GET /users/me returns the profile without secrets", async () => {
  const res = await api.get("/api/v1/users/me").set("Authorization", me.auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.email, "nusrat@example.com");
  assert.equal(res.body.preferred_language, "en");
  assert.equal(res.body.default_level, "beginner");
  assert.equal(res.body.password_hash, undefined);
});

test("PATCH /users/me updates name, language and level", async () => {
  const res = await api.patch("/api/v1/users/me").set("Authorization", me.auth)
    .send({ name: "Nusrat J. Khan", preferred_language: "bn", default_level: "university" });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Nusrat J. Khan");
  assert.equal(res.body.preferred_language, "bn");
  assert.equal(res.body.default_level, "university");
});

test("PATCH /users/me rejects empty, invalid and unknown fields", async () => {
  const send = (body) => api.patch("/api/v1/users/me").set("Authorization", me.auth).send(body);
  assert.equal((await send({})).status, 400);
  assert.equal((await send({ preferred_language: "fr" })).status, 400);
  assert.equal((await send({ role: "admin" })).status, 400, "role cannot be changed here");
  assert.equal((await send({ email: "other@example.com" })).status, 400, "email cannot be changed here");
});

test("change password: wrong current password is rejected, correct one works", async () => {
  const bad = await api.post("/api/v1/users/me/password").set("Authorization", me.auth).send({ current_password: "Nope12345", new_password: "NewPass@456" });
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.code, "WRONG_CURRENT_PASSWORD");

  const same = await api.post("/api/v1/users/me/password").set("Authorization", me.auth).send({ current_password: PASSWORD, new_password: PASSWORD });
  assert.equal(same.status, 400);

  const ok = await api.post("/api/v1/users/me/password").set("Authorization", me.auth).send({ current_password: PASSWORD, new_password: "NewPass@456" });
  assert.equal(ok.status, 204);
  assert.equal((await api.post("/api/v1/auth/login").send({ email: "nusrat@example.com", password: PASSWORD })).status, 401);
  assert.equal((await api.post("/api/v1/auth/login").send({ email: "nusrat@example.com", password: "NewPass@456" })).status, 200);
});

test("delete account needs the password and removes the user", async () => {
  const u = await createUser(api, "Delete Me", "deleteme@example.com");
  const bad = await api.delete("/api/v1/users/me").set("Authorization", u.auth).send({ password: "wrong-password" });
  assert.equal(bad.status, 400);
  const ok = await api.delete("/api/v1/users/me").set("Authorization", u.auth).send({ password: PASSWORD });
  assert.equal(ok.status, 204);
  assert.equal((await api.post("/api/v1/auth/login").send({ email: "deleteme@example.com", password: PASSWORD })).status, 401);
  assert.equal((await api.get("/api/v1/users/me").set("Authorization", u.auth)).status, 401, "old token no longer works");
});

test("an admin account cannot be deleted through the user endpoint", async () => {
  const a = await createUser(api, "Admin Person", "adminperson@example.com");
  await makeAdmin("adminperson@example.com");
  const res = await api.delete("/api/v1/users/me").set("Authorization", a.auth).send({ password: PASSWORD });
  assert.equal(res.status, 403);
});
