import "dotenv/config";
import { z } from "zod";

const bool = z.enum(["true", "false"]).transform((v) => v === "true");

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(5000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  PUBLIC_API_URL: z.string().default("http://localhost:5000"),
  DATABASE_URL: z.string().optional(),
  DATABASE_SSL: bool.default(false),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must have at least 16 characters").optional(),
  JWT_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(14).default(10),
  MAX_FILE_MB: z.coerce.number().positive().default(10),
  MAX_PAGES: z.coerce.number().int().positive().default(50),
  MAX_TEXT_CHARS: z.coerce.number().int().positive().default(50000),
  STORAGE_DRIVER: z.enum(["local", "supabase"]).default("local"),
  LOCAL_UPLOAD_DIR: z.string().default("uploads"),
  SUPABASE_URL: z.string().optional(),
  SUPABASE_SERVICE_KEY: z.string().optional(),
  SUPABASE_BUCKET: z.string().default("documents"),
  RATE_LIMIT_ENABLED: bool.default(true),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
  throw new Error(`Invalid environment variables:\n${lines}`);
}

const env = parsed.data;
if (!env.JWT_SECRET) {
  if (env.NODE_ENV === "production") throw new Error("JWT_SECRET is required in production");
  env.JWT_SECRET = "dev-only-secret-change-before-deploying";
}
if (env.STORAGE_DRIVER === "supabase" && (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY)) {
  throw new Error("SUPABASE_URL and SUPABASE_SERVICE_KEY are required when STORAGE_DRIVER=supabase");
}

export const config = Object.freeze({ ...env, MAX_FILE_BYTES: Math.floor(env.MAX_FILE_MB * 1024 * 1024) });
