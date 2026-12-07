import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config/env.js";

// Development storage on the local disk. Production uses Supabase Storage (see supabase.js).
const root = () => path.resolve(config.LOCAL_UPLOAD_DIR);

function safePath(relative) {
  const full = path.resolve(root(), relative);
  if (!full.startsWith(root() + path.sep)) throw new Error("Invalid storage path");
  return full;
}

export const localStorageDriver = {
  name: "local",
  async save(relative, buffer) {
    const full = safePath(relative);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, buffer, { flag: "wx" });
  },
  async read(relative) {
    return fs.readFile(safePath(relative));
  },
  async remove(relative) {
    await fs.rm(safePath(relative), { force: true });
    await fs.rmdir(path.dirname(safePath(relative))).catch(() => {});
  },
};
