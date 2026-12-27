import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { en } from "../i18n/en.js";
import { bn } from "../i18n/bn.js";

const SRC = path.resolve(import.meta.dirname, "..");
const files = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "tests" || e.name === "i18n" ? [] : files(full);
    return /\.(jsx?|tsx?)$/.test(e.name) ? [full] : [];
  });

// Keys written as plain strings in the code, for example t("nav.dashboard") or "validation.nameShort"
const NAMESPACES = Object.keys(en).map((k) => k.split(".")[0]);
const pattern = new RegExp(`["'](${[...new Set(NAMESPACES)].join("|")})\\.([A-Za-z0-9_.]+)["']`, "g");
const usedKeys = new Set();
for (const file of files(SRC)) {
  for (const m of fs.readFileSync(file, "utf8").matchAll(pattern)) usedKeys.add(`${m[1]}.${m[2]}`);
}

// Keys built at run time from a value
const dynamic = [
  ...["academic", "medical", "policy"].map((d) => `domain.${d}`),
  ...["pdf", "image", "text"].map((v) => `type.${v}`),
  ...["uploaded", "processing", "ready", "failed", "active", "deactivated"].map((v) => `status.${v}`),
  ...["bn", "en"].map((v) => `language.${v}`),
  ...["beginner", "university"].map((v) => `level.${v}`),
  ...["user", "admin"].map((v) => `role.${v}`),
  ...[1, 2, 3].map((v) => `strength.${v}`),
  ...["summary", "explain", "glossary", "actions", "alerts"].flatMap((v) => [`doc.tab.${v}`, `doc.aiPending.${v}`]),
  ...["checking", "online", "degraded", "offline"].map((v) => `landing.server.${v}`),
  ...["academic", "medical", "policy"].map((v) => `newDoc.domainHint.${v}`),
  ...["page", "paragraph"].flatMap((v) => [`doc.${v}Count`, `doc.${v}CountOne`]),
];

describe("interface texts", () => {
  it("Bangla has exactly the same keys as English", () => {
    expect(Object.keys(bn).sort()).toEqual(Object.keys(en).sort());
  });

  it("every key used in the code exists", () => {
    const missing = [...usedKeys, ...dynamic].filter((k) => !(k in en));
    expect(missing).toEqual([]);
  });

  it("placeholders match between languages", () => {
    const names = (s) => (s.match(/\{\w+\}/g) || []).sort().join(",");
    const different = Object.keys(en).filter((k) => names(en[k]) !== names(bn[k]));
    expect(different).toEqual([]);
  });

  it("no text is empty", () => {
    expect(Object.entries(en).filter(([, v]) => !v.trim())).toEqual([]);
    expect(Object.entries(bn).filter(([, v]) => !v.trim())).toEqual([]);
  });
});
