import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const SEED_DIR = process.env.SEED_DIR || path.resolve(here, "../../../database/seed");

// Loads dummy data for development and testing. The files use ON CONFLICT DO NOTHING, so it can run twice.
export async function runSeeds(dir = SEED_DIR, log = console.log) {
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    await db.tx((t) => t.exec(fs.readFileSync(path.join(dir, file), "utf8")));
    log(`Loaded seed ${file}`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runSeeds()
    .then(() => db.close())
    .catch(async (err) => {
      console.error("Seeding failed:", err.message);
      await db.close().catch(() => {});
      process.exit(1);
    });
}
