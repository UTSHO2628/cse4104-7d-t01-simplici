import jwt from "jsonwebtoken";
import { config } from "../config/env.js";

const ALG = { algorithm: "HS256" };

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.JWT_SECRET, { ...ALG, expiresIn: config.JWT_EXPIRES_IN });
}

export function verifyAccessToken(token) {
  const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ["HS256"] });
  if (payload.typ) throw new Error("not an access token");
  return payload;
}

// Short-lived token used in signed file URLs (local storage driver).
export function signFileToken(documentId, userId, seconds = 300) {
  return jwt.sign({ typ: "file", doc: documentId, uid: userId }, config.JWT_SECRET, { ...ALG, expiresIn: seconds });
}

export function verifyFileToken(token) {
  const payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ["HS256"] });
  if (payload.typ !== "file") throw new Error("not a file token");
  return payload;
}
