import { config } from "./config/env.js";
import { createApp } from "./app.js";
import { db } from "./db/index.js";

const app = createApp();

const server = app.listen(config.PORT, async () => {
  console.log(`SimpliCI API listening on port ${config.PORT} (${config.NODE_ENV})`);
  try {
    await db.query("SELECT 1");
    console.log("Database connection OK");
  } catch (err) {
    console.error("Database connection FAILED:", err.message);
  }
});

function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    await db.close().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("unhandledRejection", (reason) => console.error("Unhandled rejection:", reason));
