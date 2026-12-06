import { AppError } from "../utils/errors.js";
import { config } from "../config/env.js";

const body = (code, message, details) => ({ error: { code, message, ...(details ? { details } : {}) } });

export function notFoundHandler(req, res) {
  res.status(404).json(body("NOT_FOUND", `Route ${req.method} ${req.path} does not exist`));
}

// Every failure of the API ends here, so the frontend always gets the same JSON shape.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err instanceof AppError) return res.status(err.status).json(body(err.code, err.message, err.details));
  if (err?.name === "ZodError") {
    const details = err.issues.map((i) => ({ field: i.path.join("."), issue: i.message }));
    return res.status(400).json(body("VALIDATION_ERROR", details[0]?.issue ?? "Invalid input", details));
  }
  if (err?.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json(body("FILE_TOO_LARGE", `The file is larger than ${config.MAX_FILE_MB} MB`));
    return res.status(400).json(body("VALIDATION_ERROR", `Upload error: ${err.message}`));
  }
  if (err?.type === "entity.parse.failed") return res.status(400).json(body("INVALID_JSON", "The request body is not valid JSON"));
  if (err?.type === "entity.too.large") return res.status(413).json(body("PAYLOAD_TOO_LARGE", "The request body is too large"));
  if (err?.code === "23505") return res.status(409).json(body("CONFLICT", "This value already exists"));
  if (err?.code === "23503") return res.status(409).json(body("CONFLICT", "A related record is missing or still in use"));
  if (err?.code === "22P02") return res.status(400).json(body("VALIDATION_ERROR", "A value has an invalid format"));

  // Unknown error: log the cause, but never send internals to the client.
  console.error(`[error] ${req.method} ${req.path}:`, err?.stack || err);
  return res.status(500).json(body("INTERNAL_ERROR", "Something went wrong on the server"));
}
