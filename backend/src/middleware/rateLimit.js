import rateLimit from "express-rate-limit";
import { config } from "../config/env.js";

const handler = (req, res) =>
  res.status(429).json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please try again later." } });

const make = (windowMs, limit) =>
  rateLimit({ windowMs, limit, standardHeaders: "draft-7", legacyHeaders: false, handler, skip: () => !config.RATE_LIMIT_ENABLED });

export const generalLimiter = make(60 * 1000, 100); // 100 requests per minute per IP
export const authLimiter = make(15 * 60 * 1000, 30); // 30 login or register attempts per 15 minutes per IP
