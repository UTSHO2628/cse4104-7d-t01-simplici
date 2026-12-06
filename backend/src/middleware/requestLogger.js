import { config } from "../config/env.js";

// One line per request: method, path, status and time. Bodies and tokens are never logged.
export function requestLogger(req, res, next) {
  if (config.NODE_ENV === "test") return next();
  const start = Date.now();
  res.on("finish", () => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.originalUrl.split("?")[0]} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}
