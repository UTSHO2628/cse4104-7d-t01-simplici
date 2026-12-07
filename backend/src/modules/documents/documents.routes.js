import { Router } from "express";
import multer from "multer";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { PDFDocument } from "pdf-lib";
import { db } from "../../db/index.js";
import { config } from "../../config/env.js";
import { authenticate } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { AppError, badRequest, notFound, unauthorized } from "../../utils/errors.js";
import { parseId } from "../../utils/ids.js";
import { pagingSchema, offsetOf, likePattern } from "../../utils/pagination.js";
import { signFileToken, verifyFileToken } from "../../utils/jwt.js";
import { storage } from "../../storage/index.js";
import { detectFileType } from "../../storage/fileTypes.js";

export const documentsRouter = Router();
export const filesRouter = Router(); // public route that serves a file from a short-lived signed link

const DOMAINS = ["academic", "medical", "policy"];
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.MAX_FILE_BYTES, files: 1, fields: 10 } });

documentsRouter.use(authenticate);

const createSchema = z.object({
  domain: z.enum(DOMAINS, { error: "domain must be academic, medical or policy" }),
  title: z.string().trim().max(200, "Title must have at most 200 characters").optional(),
  text: z.string().max(config.MAX_TEXT_CHARS, `Text must have at most ${config.MAX_TEXT_CHARS} characters`).optional(),
  source_type: z.literal("text").optional(),
});

const listSchema = z.object({
  search: z.string().trim().max(100).optional(),
  domain: z.enum(DOMAINS).optional(),
  type: z.enum(["pdf", "image", "text"]).optional(),
  status: z.enum(["uploaded", "processing", "ready", "failed"]).optional(),
  ...pagingSchema,
});

const DOC_FIELDS = "id, title, source_type, domain, status, page_count, created_at";

// Finds a document of the logged-in user. Another user's document is reported as "not found".
async function ownDocument(req) {
  const id = parseId(req.params.id);
  const { rows } = await db.query("SELECT id, user_id, source_type, original_filename, storage_path FROM documents WHERE id = $1 AND user_id = $2", [id, req.user.id]);
  if (!rows[0]) throw notFound("Document not found");
  return rows[0];
}

// API-08: upload a PDF or image (multipart/form-data) or paste text (JSON).
documentsRouter.post("/", upload.single("file"), validate(createSchema), async (req, res) => {
  const { domain, title, text } = req.valid.body;
  const file = req.file;
  const hasText = typeof text === "string" && text.trim().length > 0;
  if (!file && !hasText) throw badRequest("Send a file or some text");
  if (file && text) throw badRequest("Send either a file or text, not both");

  const id = randomUUID();

  if (file) {
    const type = detectFileType(file.buffer);
    if (!type) throw new AppError(415, "UNSUPPORTED_FILE_TYPE", "Only PDF, JPG and PNG files are accepted");

    let pageCount = 1;
    if (type.kind === "pdf") {
      try {
        pageCount = (await PDFDocument.load(file.buffer, { ignoreEncryption: false, updateMetadata: false })).getPageCount();
      } catch {
        throw new AppError(400, "INVALID_FILE", "The PDF file is damaged or protected by a password");
      }
      if (pageCount > config.MAX_PAGES) throw new AppError(413, "FILE_TOO_LARGE", `The PDF has more than ${config.MAX_PAGES} pages`);
    }

    const original = path.basename(file.originalname || "").slice(0, 255);
    const storagePath = `${req.user.id}/${id}.${type.ext}`;
    const docTitle = title || path.parse(original).name.slice(0, 200) || "Untitled document";
    const { rows } = await db.query(
      `INSERT INTO documents (id, user_id, title, source_type, domain, original_filename, storage_path, page_count)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING ${DOC_FIELDS}`,
      [id, req.user.id, docTitle, type.kind, domain, original || null, storagePath, pageCount],
    );
    try {
      await storage.save(storagePath, file.buffer, type.mime);
    } catch (err) {
      await db.query("DELETE FROM documents WHERE id = $1", [id]);
      console.error("[storage] save failed:", err.message);
      throw new AppError(500, "STORAGE_ERROR", "The file could not be saved. Please try again.");
    }
    return res.status(201).json(rows[0]);
  }

  // Pasted text: each paragraph becomes one numbered "page", so answers can cite a paragraph (FR-15).
  const paragraphs = text.split(/\r?\n\s*\r?\n/).map((p) => p.trim()).filter(Boolean);
  const docTitle = title || text.trim().replace(/\s+/g, " ").slice(0, 40);
  const created = await db.tx(async (t) => {
    const { rows } = await t.query(
      `INSERT INTO documents (id, user_id, title, source_type, domain, page_count)
       VALUES ($1, $2, $3, 'text', $4, $5) RETURNING ${DOC_FIELDS}`,
      [id, req.user.id, docTitle, domain, paragraphs.length],
    );
    await t.query(
      `INSERT INTO document_pages (document_id, page_number, text_content, extraction_method)
       SELECT $1::uuid, u.n, u.t, 'text' FROM unnest($2::int[], $3::text[]) AS u(n, t)`,
      [id, paragraphs.map((_, i) => i + 1), paragraphs],
    );
    return rows[0];
  });
  res.status(201).json(created);
});

// API-09: list own documents with search, filters and paging.
documentsRouter.get("/", validate(listSchema, "query"), async (req, res) => {
  const { search, domain, type, status, page, limit } = req.valid.query;
  const where = ["user_id = $1"];
  const params = [req.user.id];
  const add = (sql, value) => { params.push(value); where.push(sql.replace("?", `$${params.length}`)); };
  if (search) add("title ILIKE ?", likePattern(search));
  if (domain) add("domain = ?", domain);
  if (type) add("source_type = ?", type);
  if (status) add("status = ?", status);

  const total = (await db.query(`SELECT count(*)::int AS n FROM documents WHERE ${where.join(" AND ")}`, params)).rows[0].n;
  params.push(limit, offsetOf({ page, limit }));
  const { rows } = await db.query(
    `SELECT id, title, domain, source_type, status, created_at FROM documents
     WHERE ${where.join(" AND ")} ORDER BY created_at DESC, id LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  res.json({ items: rows, page, limit, total });
});

// API-10: details of one document and the id of its latest simplification.
documentsRouter.get("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await db.query(
    `SELECT d.id, d.title, d.source_type, d.domain, d.status, d.page_count, d.original_filename, d.created_at,
            (SELECT s.id FROM simplifications s WHERE s.document_id = d.id ORDER BY s.created_at DESC LIMIT 1) AS latest_simplification_id
     FROM documents d WHERE d.id = $1 AND d.user_id = $2`,
    [id, req.user.id],
  );
  if (!rows[0]) throw notFound("Document not found");
  res.json(rows[0]);
});

// API-11: the stored page (or paragraph) texts, used by the split-view reader.
documentsRouter.get("/:id/pages", async (req, res) => {
  const doc = await ownDocument(req);
  const { rows } = await db.query(
    "SELECT page_number, text_content, extraction_method FROM document_pages WHERE document_id = $1 ORDER BY page_number",
    [doc.id],
  );
  res.json({ pages: rows });
});

// API-12: a short-lived signed link to the original file.
documentsRouter.get("/:id/file", async (req, res) => {
  const doc = await ownDocument(req);
  if (!doc.storage_path) throw notFound("This document has no original file (it was pasted as text)");
  const expiresIn = 300;
  const url = storage.signedUrl
    ? await storage.signedUrl(doc.storage_path, expiresIn)
    : `${config.PUBLIC_API_URL}/api/v1/files/${signFileToken(doc.id, req.user.id, expiresIn)}`;
  res.json({ url, expires_in: expiresIn });
});

// API-13: delete the document, its rows (cascade) and its file.
documentsRouter.delete("/:id", async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await db.query("DELETE FROM documents WHERE id = $1 AND user_id = $2 RETURNING storage_path", [id, req.user.id]);
  if (!rows[0]) throw notFound("Document not found");
  if (rows[0].storage_path) await storage.remove(rows[0].storage_path).catch((e) => console.error("[storage] remove failed:", e.message));
  res.status(204).end();
});

// Serves a file for the local storage driver. The signed token replaces the Authorization header.
filesRouter.get("/:token", async (req, res) => {
  let payload;
  try {
    payload = verifyFileToken(req.params.token);
  } catch {
    throw unauthorized("The download link is invalid or has expired", "INVALID_TOKEN");
  }
  const { rows } = await db.query("SELECT storage_path, original_filename FROM documents WHERE id = $1 AND user_id = $2", [payload.doc, payload.uid]);
  if (!rows[0]?.storage_path) throw notFound("File not found");
  const buffer = await storage.read(rows[0].storage_path);
  const type = detectFileType(buffer);
  const safeName = (rows[0].original_filename || "document").replace(/[^\w.\-]+/g, "_");
  res.set({ "Content-Type": type?.mime || "application/octet-stream", "Content-Disposition": `inline; filename="${safeName}"`, "Cache-Control": "private, no-store" });
  res.send(buffer);
});
