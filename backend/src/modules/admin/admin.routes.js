import { Router } from "express";
import { z } from "zod";
import { db } from "../../db/index.js";
import { authenticate, requireRole } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { AppError, badRequest, notFound } from "../../utils/errors.js";
import { parseId } from "../../utils/ids.js";
import { pagingSchema, offsetOf, likePattern } from "../../utils/pagination.js";

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole("admin"));

const listSchema = z.object({
  search: z.string().trim().max(100).optional(),
  role: z.enum(["user", "admin"]).optional(),
  status: z.enum(["active", "deactivated"]).optional(),
  ...pagingSchema,
});
const patchSchema = z.object({ is_active: z.boolean({ error: "is_active must be true or false" }) }).strict();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD");
const statsSchema = z.object({ from: day.optional(), to: day.optional(), interval: z.literal("day").default("day") });

// API-30: list users (no document content, no password data).
adminRouter.get("/users", validate(listSchema, "query"), async (req, res) => {
  const { search, role, status, page, limit } = req.valid.query;
  const where = ["true"];
  const params = [];
  const add = (sql, value) => { params.push(value); where.push(sql.replace("?", `$${params.length}`)); };
  if (search) { params.push(likePattern(search)); where.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length})`); }
  if (role) add("role = ?", role);
  if (status) add("is_active = ?", status === "active");

  const total = (await db.query(`SELECT count(*)::int AS n FROM users WHERE ${where.join(" AND ")}`, params)).rows[0].n;
  params.push(limit, offsetOf({ page, limit }));
  const { rows } = await db.query(
    `SELECT id, name, email, role, is_active FROM users WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC, id LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params,
  );
  res.json({ items: rows, page, limit, total });
});

// API-31: deactivate or reactivate an account. A deactivated user cannot log in or use an old token.
adminRouter.patch("/users/:id", validate(patchSchema), async (req, res) => {
  const id = parseId(req.params.id);
  if (id === req.user.id) throw new AppError(400, "CANNOT_DEACTIVATE_SELF", "You cannot change the status of your own account");
  const { rows } = await db.query("UPDATE users SET is_active = $1 WHERE id = $2 RETURNING id, name, email, role, is_active", [req.valid.body.is_active, id]);
  if (!rows[0]) throw notFound("User not found");
  res.json(rows[0]);
});

// API-26: totals and a daily series for the admin dashboard. Numbers only, never document content.
adminRouter.get("/stats", validate(statsSchema, "query"), async (req, res) => {
  const today = new Date();
  const iso = (d) => d.toISOString().slice(0, 10);
  const to = req.valid.query.to ?? iso(today);
  const from = req.valid.query.from ?? iso(new Date(today.getTime() - 29 * 86400000));
  const span = (Date.parse(to) - Date.parse(from)) / 86400000;
  if (!(span >= 0)) throw badRequest("'from' must not be after 'to'");
  if (span > 365) throw badRequest("The date range can be at most 366 days");

  const totals = (await db.query(
    `SELECT (SELECT count(*) FROM users)::int AS users, (SELECT count(*) FROM documents)::int AS documents,
            (SELECT count(*) FROM simplifications)::int AS simplifications, (SELECT count(*) FROM chat_messages WHERE role = 'user')::int AS chat_messages`,
  )).rows[0];

  const series = (await db.query(
    `WITH days AS (SELECT d::date AS day FROM generate_series($1::date, $2::date, interval '1 day') AS d)
     SELECT to_char(days.day, 'YYYY-MM-DD') AS date,
       (SELECT count(*) FROM users x WHERE (x.created_at AT TIME ZONE 'UTC')::date = days.day)::int AS users,
       (SELECT count(*) FROM documents x WHERE (x.created_at AT TIME ZONE 'UTC')::date = days.day)::int AS documents,
       (SELECT count(*) FROM simplifications x WHERE (x.created_at AT TIME ZONE 'UTC')::date = days.day)::int AS simplifications,
       (SELECT count(*) FROM chat_messages x WHERE x.role = 'user' AND (x.created_at AT TIME ZONE 'UTC')::date = days.day)::int AS chat_messages
     FROM days ORDER BY days.day`,
    [from, to],
  )).rows;
  res.json({ totals, series });
});
