import { Router } from "express";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { db } from "../../db/index.js";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/auth.js";
import { authLimiter } from "../../middleware/rateLimit.js";
import { hashPassword, verifyPassword, DUMMY_HASH } from "../../utils/password.js";
import { signAccessToken } from "../../utils/jwt.js";
import { conflict, forbidden, unauthorized } from "../../utils/errors.js";

export const authRouter = Router();

const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(255);
// bcrypt only uses the first 72 bytes of a password, so longer passwords are rejected.
const password = z.string().min(8, "Password must have at least 8 characters").max(72, "Password must have at most 72 characters");

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must have at least 2 characters").max(100),
  email,
  password,
});
const loginSchema = z.object({ email, password: z.string().min(1, "Password is required") });

// API-01: create a User account. The role is always 'user'; it cannot be sent by the client.
authRouter.post("/register", authLimiter, validate(registerSchema), async (req, res) => {
  const { name, email, password } = req.valid.body;
  const hash = await hashPassword(password);
  try {
    const { rows } = await db.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, role, created_at",
      [name, email, hash],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === "23505") throw conflict("EMAIL_EXISTS", "This email is already registered");
    throw err;
  }
});

// API-02: check the credentials and return a JWT.
authRouter.post("/login", authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.valid.body;
  const { rows } = await db.query(
    "SELECT id, name, email, role, password_hash, preferred_language, default_level, is_active FROM users WHERE lower(email) = $1",
    [email],
  );
  const user = rows[0];
  // Same message and similar time for an unknown email and a wrong password, so accounts cannot be guessed.
  const ok = await verifyPassword(password, user ? user.password_hash : DUMMY_HASH);
  if (!user || !ok) throw unauthorized("Wrong email or password", "INVALID_CREDENTIALS");
  if (!user.is_active) throw forbidden("This account has been deactivated", "ACCOUNT_DEACTIVATED");

  await db.query("UPDATE users SET last_login_at = now() WHERE id = $1", [user.id]);
  const token = signAccessToken(user);
  const { exp, iat } = jwt.decode(token);
  res.json({
    token,
    token_type: "Bearer",
    expires_in: exp - iat,
    user: { id: user.id, name: user.name, role: user.role, preferred_language: user.preferred_language, default_level: user.default_level },
  });
});

// API-03: tokens are stateless, so the client deletes its token. The endpoint confirms the session was valid.
authRouter.post("/logout", authenticate, (req, res) => {
  res.status(204).end();
});
