import { z } from "zod";

export const pagingSchema = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
};

export const offsetOf = ({ page, limit }) => (page - 1) * limit;

// Escape % and _ so that a search text is matched literally inside ILIKE.
export const likePattern = (text) => `%${String(text).replace(/[\\%_]/g, (c) => "\\" + c)}%`;
