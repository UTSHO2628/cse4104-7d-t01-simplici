import { Router } from "express";
import { z } from "zod";
import { db } from "../../db/index.js";
import { authenticate } from "../../middleware/auth.js";
import { validate } from "../../middleware/validate.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { AppError, forbidden } from "../../utils/errors.js";
import { storage } from "../../storage/index.js";

export const usersRouter = Router();
usersRouter.use(authenticate);

const updateSchema = z
  .object({
    name: z.string().trim().min(2, "Name must have at least 2 characters").max(100),
    preferred_language: z.enum(["bn", "en"], { error: "preferred_language must be bn or en" }),
    default_level: z.enum(["beginner", "university"], { error: "default_level must be beginner or university" }),
  })
  .partial()
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: "Send at least one field to update" });

const passwordSchema = z.object({
  current_password: z.string().min(1, "Current password is required"),
  new_password: z.string().min(8, "New password must have at least 8 characters").max(72, "New password must have at most 72 characters"),
});
const deleteSchema = z.object({ password: z.string().min(1, "Password is required to confirm") });

const wrongPassword = () => new AppError(400, "WRONG_CURRENT_PASSWORD", "The password is not correct");

// API-04: own profile and settings.
usersRouter.get("/me", (req, res) => res.json(req.user));

// API-05: update name, preferred language or default reading level.
usersRouter.patch("/me", validate(updateSchema), async (req, res) => {
  const entries = Object.entries(req.valid.body);
  const sets = entries.map(([key], i) => `${key} = $${i + 2}`).join(", "); // keys come from the Zod schema, never from the client
  const { rows } = await db.query(
    `UPDATE users SET ${sets} WHERE id = $1 RETURNING id, name, email, role, preferred_language, default_level, created_at`,
    [req.user.id, ...entries.map(([, v]) => v)],
  );
  res.json(rows[0]);
});

// API-06: change password after checking the current one.
usersRouter.post("/me/password", validate(passwordSchema), async (req, res) => {
  const { current_password, new_password } = req.valid.body;
  const { rows } = await db.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
  if (!(await verifyPassword(current_password, rows[0].password_hash))) throw wrongPassword();
  if (current_password === new_password) throw new AppError(400, "VALIDATION_ERROR", "The new password must be different from the current one");
  await db.query("UPDATE users SET password_hash = $1 WHERE id = $2", [await hashPassword(new_password), req.user.id]);
  res.status(204).end();
});

// API-07: delete the account and, through ON DELETE CASCADE, all of its data.
usersRouter.delete("/me", validate(deleteSchema), async (req, res) => {
  if (req.user.role === "admin") throw forbidden("Admin accounts are managed by the team and cannot be deleted here");
  const { rows } = await db.query("SELECT password_hash FROM users WHERE id = $1", [req.user.id]);
  if (!(await verifyPassword(req.valid.body.password, rows[0].password_hash))) throw wrongPassword();

  const files = (await db.query("SELECT storage_path FROM documents WHERE user_id = $1 AND storage_path IS NOT NULL", [req.user.id])).rows;
  await db.query("DELETE FROM users WHERE id = $1", [req.user.id]);
  await Promise.allSettled(files.map((f) => storage.remove(f.storage_path)));
  res.status(204).end();
});
