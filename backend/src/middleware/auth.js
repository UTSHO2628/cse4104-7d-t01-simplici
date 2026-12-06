import { db } from "../db/index.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { forbidden, unauthorized } from "../utils/errors.js";

// Checks the Bearer token, then loads the user from the database, so that a deactivated user is blocked at once.
export async function authenticate(req, res, next) {
  const header = req.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) throw unauthorized("Send the token as 'Authorization: Bearer <token>'");

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw unauthorized("The token is invalid or has expired", "INVALID_TOKEN");
  }

  const { rows } = await db.query(
    "SELECT id, name, email, role, preferred_language, default_level, is_active, created_at FROM users WHERE id = $1",
    [payload.sub],
  );
  const user = rows[0];
  if (!user) throw unauthorized("The account of this token no longer exists", "INVALID_TOKEN");
  if (!user.is_active) throw forbidden("This account has been deactivated", "ACCOUNT_DEACTIVATED");
  req.user = user;
  next();
}

export const requireRole = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user?.role)) throw forbidden("You do not have permission for this action");
  next();
};
