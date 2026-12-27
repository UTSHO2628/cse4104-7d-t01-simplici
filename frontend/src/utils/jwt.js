// Reads the payload of a JWT without verifying it (the server verifies every request).
export function decodeJwt(token) {
  try {
    const part = String(token).split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(part.length / 4) * 4, "=");
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

// Milliseconds until the token expires (negative when it has expired), or null when unknown.
export function msUntilExpiry(token, now = Date.now()) {
  const payload = decodeJwt(token);
  if (!payload?.exp) return null;
  return payload.exp * 1000 - now;
}

export function isTokenExpired(token, now = Date.now()) {
  const ms = msUntilExpiry(token, now);
  return ms !== null && ms <= 0;
}
