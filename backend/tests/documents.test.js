import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { setup, teardown, createUser, db, pdfBuffer, PNG_1X1 } from "./helpers.js";

let api, alice, bob;
before(async () => {
  api = await setup();
  alice = await createUser(api, "Alice Rahman", "alice@example.com");
  bob = await createUser(api, "Bob Karim", "bob@example.com");
});
after(teardown);

const post = (u) => api.post("/api/v1/documents").set("Authorization", u.auth);

test("documents need a login", async () => {
  assert.equal((await api.get("/api/v1/documents")).status, 401);
  assert.equal((await api.post("/api/v1/documents").send({ domain: "policy", text: "x" })).status, 401);
});

test("paste text: paragraphs become numbered pages", async () => {
  const text = "First paragraph about eligibility.\n\nSecond paragraph about the deadline.\r\n\r\nThird paragraph about documents.";
  const res = await post(alice).send({ domain: "policy", text, title: "Scholarship notice" });
  assert.equal(res.status, 201);
  assert.equal(res.body.source_type, "text");
  assert.equal(res.body.status, "uploaded");
  assert.equal(res.body.page_count, 3);
  assert.equal(res.body.title, "Scholarship notice");

  const pages = await api.get(`/api/v1/documents/${res.body.id}/pages`).set("Authorization", alice.auth);
  assert.equal(pages.status, 200);
  assert.deepEqual(pages.body.pages.map((p) => p.page_number), [1, 2, 3]);
  assert.match(pages.body.pages[1].text_content, /deadline/);
  assert.equal(pages.body.pages[0].extraction_method, "text");
});

test("a pasted text gets a default title from its first words", async () => {
  const res = await post(alice).send({ domain: "academic", text: "Deep learning has changed how we read and write about science." });
  assert.equal(res.status, 201);
  assert.ok(res.body.title.startsWith("Deep learning has changed"));
});

test("upload a PDF: type, page count and stored file", async () => {
  const res = await post(alice).field("domain", "medical").field("title", "Blood report").attach("file", await pdfBuffer(2), "report.pdf");
  assert.equal(res.status, 201);
  assert.equal(res.body.source_type, "pdf");
  assert.equal(res.body.page_count, 2);
  const { rows } = await db.query("SELECT storage_path, original_filename FROM documents WHERE id = $1", [res.body.id]);
  assert.equal(rows[0].original_filename, "report.pdf");
  assert.ok(fs.existsSync(path.join(process.env.LOCAL_UPLOAD_DIR, rows[0].storage_path)), "file exists on disk");
});

test("upload a PNG image", async () => {
  const res = await post(alice).field("domain", "policy").attach("file", PNG_1X1, "scan.png");
  assert.equal(res.status, 201);
  assert.equal(res.body.source_type, "image");
  assert.equal(res.body.page_count, 1);
  assert.equal(res.body.title, "scan", "title defaults to the file name");
});

test("a signed file link serves the original file", async () => {
  const doc = await post(alice).field("domain", "policy").attach("file", await pdfBuffer(1), "notice.pdf");
  const link = await api.get(`/api/v1/documents/${doc.body.id}/file`).set("Authorization", alice.auth);
  assert.equal(link.status, 200);
  assert.equal(link.body.expires_in, 300);
  const url = new URL(link.body.url);
  const file = await api.get(url.pathname);
  assert.equal(file.status, 200);
  assert.equal(file.headers["content-type"], "application/pdf");
  assert.equal(file.body.subarray(0, 5).toString(), "%PDF-");
  assert.equal((await api.get("/api/v1/files/not-a-token")).status, 401);
  assert.equal((await api.get(`/api/v1/files/${alice.token}`)).status, 401, "a login token is not a file token");
});

test("pasted text has no original file", async () => {
  const doc = await post(alice).send({ domain: "policy", text: "Only text here." });
  const res = await api.get(`/api/v1/documents/${doc.body.id}/file`).set("Authorization", alice.auth);
  assert.equal(res.status, 404);
});

test("a renamed file is rejected by its real type (415)", async () => {
  const res = await post(alice).field("domain", "policy").attach("file", Buffer.from("This is plain text, not a PDF"), "fake.pdf");
  assert.equal(res.status, 415);
  assert.equal(res.body.error.code, "UNSUPPORTED_FILE_TYPE");
});

test("a damaged PDF is rejected (400)", async () => {
  const res = await post(alice).field("domain", "policy").attach("file", Buffer.from("%PDF-1.4 this is broken"), "broken.pdf");
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_FILE");
});

test("too many pages and too large files are rejected (413)", async () => {
  const pages = await post(alice).field("domain", "policy").attach("file", await pdfBuffer(6), "long.pdf");
  assert.equal(pages.status, 413);
  assert.equal(pages.body.error.code, "FILE_TOO_LARGE");
  const big = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(1.2 * 1024 * 1024, 65)]);
  const size = await post(alice).field("domain", "policy").attach("file", big, "big.pdf");
  assert.equal(size.status, 413);
  assert.equal(size.body.error.code, "FILE_TOO_LARGE");
});

test("input validation: domain, empty body, empty text, long text, both file and text", async () => {
  assert.equal((await post(alice).send({ domain: "sports", text: "x" })).status, 400);
  assert.equal((await post(alice).send({ domain: "policy" })).status, 400);
  assert.equal((await post(alice).send({ domain: "policy", text: "   " })).status, 400);
  assert.equal((await post(alice).send({ domain: "policy", text: "a".repeat(2001) })).status, 400);
  const both = await post(alice).field("domain", "policy").field("text", "hello").attach("file", PNG_1X1, "a.png");
  assert.equal(both.status, 400);
});

test("a broken JSON body gives INVALID_JSON, not a crash", async () => {
  const res = await post(alice).set("Content-Type", "application/json").send('{"domain": "policy", ');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_JSON");
});

test("list: filters, search, paging and newest first", async () => {
  const c = await createUser(api, "Carol Das", "carol@example.com");
  for (const [title, domain] of [["Alpha notice", "policy"], ["Beta paper", "academic"], ["Gamma report", "medical"], ["Delta notice", "policy"], ["100% sure_file", "academic"]]) {
    assert.equal((await post(c).send({ domain, title, text: "some text" })).status, 201);
  }
  const all = await api.get("/api/v1/documents").set("Authorization", c.auth);
  assert.equal(all.body.total, 5);
  assert.equal(all.body.items[0].title, "100% sure_file", "newest first");
  assert.equal(all.body.items[0].user_id, undefined);

  const policy = await api.get("/api/v1/documents?domain=policy").set("Authorization", c.auth);
  assert.equal(policy.body.total, 2);

  const search = await api.get("/api/v1/documents?search=NOTICE").set("Authorization", c.auth);
  assert.equal(search.body.total, 2, "search ignores letter case");

  const literal = await api.get("/api/v1/documents?search=" + encodeURIComponent("100%")).set("Authorization", c.auth);
  assert.equal(literal.body.total, 1, "% is matched literally");

  const page2 = await api.get("/api/v1/documents?limit=2&page=2").set("Authorization", c.auth);
  assert.equal(page2.body.items.length, 2);
  assert.equal(page2.body.page, 2);
  assert.equal(page2.body.total, 5);

  assert.equal((await api.get("/api/v1/documents?limit=500").set("Authorization", c.auth)).status, 400);
  assert.equal((await api.get("/api/v1/documents?domain=nope").set("Authorization", c.auth)).status, 400);
});

test("get one document includes the latest simplification id (null for now)", async () => {
  const doc = await post(alice).send({ domain: "policy", text: "Hello world." });
  const res = await api.get(`/api/v1/documents/${doc.body.id}`).set("Authorization", alice.auth);
  assert.equal(res.status, 200);
  assert.equal(res.body.latest_simplification_id, null);
  assert.equal(res.body.domain, "policy");
});

test("a user cannot see, read or delete another user's document", async () => {
  const doc = await post(alice).send({ domain: "policy", text: "Private text." });
  const id = doc.body.id;
  for (const [method, url] of [["get", `/api/v1/documents/${id}`], ["get", `/api/v1/documents/${id}/pages`], ["get", `/api/v1/documents/${id}/file`], ["delete", `/api/v1/documents/${id}`]]) {
    const res = await api[method](url).set("Authorization", bob.auth);
    assert.equal(res.status, 404, `${method} ${url}`);
  }
  const bobList = await api.get("/api/v1/documents").set("Authorization", bob.auth);
  assert.equal(bobList.body.total, 0);
});

test("a malformed id is reported as not found", async () => {
  assert.equal((await api.get("/api/v1/documents/not-a-uuid").set("Authorization", alice.auth)).status, 404);
  assert.equal((await api.get("/api/v1/documents/00000000-0000-4000-8000-000000000999").set("Authorization", alice.auth)).status, 404);
});

test("delete removes the document, its pages and its file", async () => {
  const doc = await post(alice).field("domain", "policy").attach("file", await pdfBuffer(1), "to-delete.pdf");
  const { rows } = await db.query("SELECT storage_path FROM documents WHERE id = $1", [doc.body.id]);
  const full = path.join(process.env.LOCAL_UPLOAD_DIR, rows[0].storage_path);
  assert.ok(fs.existsSync(full));

  const text = await post(alice).send({ domain: "policy", text: "One.\n\nTwo." });
  assert.equal((await api.delete(`/api/v1/documents/${text.body.id}`).set("Authorization", alice.auth)).status, 204);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM document_pages WHERE document_id = $1", [text.body.id])).rows[0].n, 0, "pages deleted by cascade");

  assert.equal((await api.delete(`/api/v1/documents/${doc.body.id}`).set("Authorization", alice.auth)).status, 204);
  assert.ok(!fs.existsSync(full), "file removed from storage");
  assert.equal((await api.get(`/api/v1/documents/${doc.body.id}`).set("Authorization", alice.auth)).status, 404);
});

test("deleting an account removes the documents and the files of that user", async () => {
  const d = await createUser(api, "Dina Sultana", "dina@example.com");
  const doc = await post(d).field("domain", "policy").attach("file", await pdfBuffer(1), "mine.pdf");
  const { rows } = await db.query("SELECT storage_path FROM documents WHERE id = $1", [doc.body.id]);
  const full = path.join(process.env.LOCAL_UPLOAD_DIR, rows[0].storage_path);
  assert.ok(fs.existsSync(full));
  const del = await api.delete("/api/v1/users/me").set("Authorization", d.auth).send({ password: "Password@123" });
  assert.equal(del.status, 204);
  assert.equal((await db.query("SELECT count(*)::int AS n FROM documents WHERE id = $1", [doc.body.id])).rows[0].n, 0);
  assert.ok(!fs.existsSync(full));
});
