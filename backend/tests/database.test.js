// Tests the database itself: the rules written in the migration must hold even without the API.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { setup, teardown, createUser, db } from "./helpers.js";

let api, user;
before(async () => {
  api = await setup();
  user = await createUser(api, "Rahim Uddin", "rahim@example.com");
});
after(teardown);

// Creates a document with a page, a simplification, a chat message, feedback and a share link.
async function buildTree(tag) {
  const doc = (await db.query(
    "INSERT INTO documents (user_id, title, source_type, domain, page_count) VALUES ($1, $2, 'text', 'policy', 1) RETURNING id",
    [user.id, `Doc ${tag}`],
  )).rows[0].id;
  await db.query("INSERT INTO document_pages (document_id, page_number, text_content) VALUES ($1, 1, 'Page text')", [doc]);
  const simp = (await db.query(
    "INSERT INTO simplifications (document_id, language, reading_level, domain) VALUES ($1, 'en', 'beginner', 'policy') RETURNING id",
    [doc],
  )).rows[0].id;
  const msg = (await db.query(
    "INSERT INTO chat_messages (document_id, user_id, role, content) VALUES ($1, $2, 'user', 'A question') RETURNING id",
    [doc, user.id],
  )).rows[0].id;
  await db.query("INSERT INTO feedback (user_id, simplification_id, rating) VALUES ($1, $2, 1)", [user.id, simp]);
  await db.query("INSERT INTO share_links (simplification_id, created_by, token, expires_at) VALUES ($1, $2, $3, now() + interval '1 day')", [simp, user.id, `token-${tag}`]);
  return { doc, simp, msg };
}
const count = async (table) => (await db.query(`SELECT count(*)::int AS n FROM ${table}`)).rows[0].n;

test("email is unique, ignoring letter case", async () => {
  await assert.rejects(
    db.query("INSERT INTO users (name, email, password_hash) VALUES ('Other', 'RAHIM@Example.com', 'x')"),
    /users_email_unique/,
  );
});

test("a short or blank name is rejected by the database", async () => {
  await assert.rejects(db.query("INSERT INTO users (name, email, password_hash) VALUES (' a ', 'short@example.com', 'x')"), /users_name_not_blank/);
});

test("enum columns reject values outside the design", async () => {
  await assert.rejects(
    db.query("INSERT INTO documents (user_id, title, source_type, domain) VALUES ($1, 't', 'text', 'legal')", [user.id]),
    /invalid input value for enum/,
  );
  await assert.rejects(db.query("UPDATE users SET role = 'superuser' WHERE id = $1", [user.id]), /invalid input value for enum/);
});

test("a foreign key must point to an existing row", async () => {
  await assert.rejects(
    db.query("INSERT INTO documents (user_id, title, source_type, domain) VALUES ('00000000-0000-4000-8000-0000000000aa', 't', 'text', 'policy')"),
    /documents_user_id_fkey/,
  );
});

test("page numbers start at 1 and are unique within a document", async () => {
  const { doc } = await buildTree("pages");
  await assert.rejects(db.query("INSERT INTO document_pages (document_id, page_number) VALUES ($1, 1)", [doc]), /document_pages_unique_page/);
  await assert.rejects(db.query("INSERT INTO document_pages (document_id, page_number) VALUES ($1, 0)", [doc]), /page_number_check/);
});

test("feedback: rating must be 1 or -1, with exactly one target, rated once per user", async () => {
  const { simp, msg } = await buildTree("feedback");
  await assert.rejects(db.query("INSERT INTO feedback (user_id, chat_message_id, rating) VALUES ($1, $2, 5)", [user.id, msg]), /feedback_rating_check/);
  await assert.rejects(
    db.query("INSERT INTO feedback (user_id, simplification_id, chat_message_id, rating) VALUES ($1, $2, $3, 1)", [user.id, simp, msg]),
    /feedback_one_target/,
  );
  await assert.rejects(db.query("INSERT INTO feedback (user_id, rating) VALUES ($1, 1)", [user.id]), /feedback_one_target/);
  // the same user cannot rate the same simplification twice (buildTree already added one rating)
  await assert.rejects(db.query("INSERT INTO feedback (user_id, simplification_id, rating) VALUES ($1, $2, -1)", [user.id, simp]), /feedback_user_simplification_unique/);
  // a different, valid rating on a chat message works once
  await db.query("INSERT INTO feedback (user_id, chat_message_id, rating) VALUES ($1, $2, -1)", [user.id, msg]);
  await assert.rejects(db.query("INSERT INTO feedback (user_id, chat_message_id, rating) VALUES ($1, $2, 1)", [user.id, msg]), /feedback_user_message_unique/);
});

test("counts and sizes cannot be negative; share tokens are unique", async () => {
  const { doc, simp } = await buildTree("numbers");
  await assert.rejects(db.query("UPDATE documents SET page_count = -1 WHERE id = $1", [doc]), /page_count_check/);
  await assert.rejects(db.query("UPDATE simplifications SET input_tokens = -5 WHERE id = $1", [simp]), /input_tokens_check/);
  await assert.rejects(
    db.query("INSERT INTO share_links (simplification_id, created_by, token, expires_at) VALUES ($1, $2, 'token-numbers', now())", [simp, user.id]),
    /share_links_token_key/,
  );
});

test("deleting a document removes its pages, results, chat, feedback and share links", async () => {
  const before = {};
  for (const t of ["document_pages", "simplifications", "chat_messages", "feedback", "share_links"]) before[t] = await count(t);
  const { doc } = await buildTree("cascade-doc");
  for (const t of Object.keys(before)) assert.equal(await count(t), before[t] + 1, `${t} row added`);
  await db.query("DELETE FROM documents WHERE id = $1", [doc]);
  for (const t of Object.keys(before)) assert.equal(await count(t), before[t], `${t} row removed by cascade`);
});

test("deleting a user removes everything that user owns", async () => {
  const owner = await createUser(api, "Temp Owner", "temp.owner@example.com");
  await db.query("INSERT INTO documents (user_id, title, source_type, domain, page_count) VALUES ($1, 'Owned', 'text', 'policy', 0)", [owner.id]);
  await db.query("DELETE FROM users WHERE id = $1", [owner.id]);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM documents WHERE user_id = $1", [owner.id])).rows[0].n, 0);
});
