import { z } from "zod";
import { notFound } from "./errors.js";

const uuid = z.string().uuid();

// A malformed id is reported as "not found", the same as an id that does not exist.
export function parseId(value) {
  const r = uuid.safeParse(value);
  if (!r.success) throw notFound();
  return r.data;
}
