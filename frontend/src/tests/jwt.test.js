import { describe, expect, it } from "vitest";
import { decodeJwt, isTokenExpired, msUntilExpiry } from "../utils/jwt.js";

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const token = (payload) => `${b64url({ alg: "HS256", typ: "JWT" })}.${b64url(payload)}.signature`;

describe("JWT helpers", () => {
  it("reads the payload", () => {
    expect(decodeJwt(token({ sub: "u1", role: "admin", exp: 100 }))).toEqual({ sub: "u1", role: "admin", exp: 100 });
  });
  it("returns null for a broken token", () => {
    expect(decodeJwt("not-a-token")).toBe(null);
    expect(msUntilExpiry("x.y.z")).toBe(null);
  });
  it("detects expiry", () => {
    const now = 1_000_000_000_000;
    const exp = now / 1000 + 60;
    expect(msUntilExpiry(token({ exp }), now)).toBe(60_000);
    expect(isTokenExpired(token({ exp }), now)).toBe(false);
    expect(isTokenExpired(token({ exp }), now + 61_000)).toBe(true);
  });
});
