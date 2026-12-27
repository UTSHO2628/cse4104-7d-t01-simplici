const locale = (lang) => (lang === "bn" ? "bn-BD" : "en-GB");

export function formatDate(value, lang = "en", withYear = true) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(locale(lang), {
    day: "2-digit",
    month: "short",
    ...(withYear ? { year: "numeric" } : {}),
  }).format(date);
}

export function formatNumber(value, lang = "en") {
  return new Intl.NumberFormat(locale(lang)).format(Number(value) || 0);
}

export function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const firstName = (name) => String(name || "").trim().split(/\s+/)[0] || "";

export const initials = (name) =>
  String(name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "?";

// "YYYY-MM-DD" of a date, in UTC like the backend statistics
export const isoDay = (date) => date.toISOString().slice(0, 10);
