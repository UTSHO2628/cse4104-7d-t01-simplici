import express from "express";
import cors from "cors";
import helmet from "helmet";
import { config } from "./config/env.js";
import { db } from "./db/index.js";
import { generalLimiter } from "./middleware/rateLimit.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { usersRouter } from "./modules/users/users.routes.js";
import { documentsRouter, filesRouter } from "./modules/documents/documents.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";

// The app is built by a function so that tests can create a fresh one.
export function createApp() {
  const app = express();
  if (config.NODE_ENV === "production") app.set("trust proxy", 1); // Render sits behind a proxy
  app.disable("x-powered-by");

  app.use(helmet());
  app.use(cors({ origin: config.CLIENT_ORIGIN.split(",").map((o) => o.trim()), methods: ["GET", "POST", "PATCH", "DELETE"] }));
  app.use(express.json({ limit: "1mb" }));
  app.use(requestLogger);
  app.use("/api/v1", generalLimiter);

  // API-32: health check, also used to wake the free Render server before a demo.
  app.get("/api/v1/health", async (req, res) => {
    try {
      await db.query("SELECT 1");
      res.json({ status: "ok", database: "up", time: new Date().toISOString() });
    } catch {
      res.status(503).json({ status: "degraded", database: "down", time: new Date().toISOString() });
    }
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/users", usersRouter);
  app.use("/api/v1/documents", documentsRouter);
  app.use("/api/v1/files", filesRouter);
  app.use("/api/v1/admin", adminRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
