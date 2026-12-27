// Client-side validation. The rules mirror the Zod schemas of the backend, so invalid data is stopped
// before it is sent. Every function returns an object { field: "i18n.key" }; an empty object means valid.

export const LIMITS = {
  nameMin: 2,
  nameMax: 100,
  passwordMin: 8,
  passwordMax: 72, // bcrypt uses only the first 72 bytes
  titleMax: 200,
  textMin: 20,
  textMax: Number(import.meta.env?.VITE_MAX_TEXT_CHARS) || 50000,
  fileMaxMb: Number(import.meta.env?.VITE_MAX_FILE_MB) || 10,
};

export const DOMAINS = ["academic", "medical", "policy"];
const FILE_TYPES = {
  "application/pdf": "pdf",
  "image/jpeg": "image",
  "image/png": "image",
};
const FILE_EXTENSIONS = { pdf: "pdf", jpg: "image", jpeg: "image", png: "image" };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isEmail = (value) => EMAIL.test(String(value || "").trim());

export function validateName(name) {
  const value = String(name || "").trim();
  if (!value) return "validation.nameRequired";
  if (value.length < LIMITS.nameMin) return "validation.nameShort";
  if (value.length > LIMITS.nameMax) return "validation.nameLong";
  return null;
}

export function validateEmail(email) {
  if (!String(email || "").trim()) return "validation.emailRequired";
  if (!isEmail(email)) return "validation.emailInvalid";
  return null;
}

export function validateNewPassword(password) {
  if (!password) return "validation.passwordRequired";
  if (password.length < LIMITS.passwordMin) return "validation.passwordShort";
  if (password.length > LIMITS.passwordMax) return "validation.passwordLong";
  return null;
}

const clean = (errors) => Object.fromEntries(Object.entries(errors).filter(([, v]) => v));

export function validateLogin({ email, password }) {
  return clean({
    email: validateEmail(email),
    password: password ? null : "validation.passwordRequired",
  });
}

export function validateRegister({ name, email, password, confirm, consent }) {
  return clean({
    name: validateName(name),
    email: validateEmail(email),
    password: validateNewPassword(password),
    confirm: !confirm ? "validation.confirmRequired" : confirm !== password ? "validation.passwordMismatch" : null,
    consent: consent ? null : "validation.consentRequired",
  });
}

export function validatePasswordChange({ current, next, confirm }) {
  return clean({
    current: current ? null : "validation.currentPasswordRequired",
    next: validateNewPassword(next) || (current && next === current ? "validation.newPasswordSame" : null),
    confirm: !confirm ? "validation.confirmRequired" : confirm !== next ? "validation.passwordMismatch" : null,
  });
}

// Returns "pdf", "image" or null.
export function fileKind(file) {
  if (!file) return null;
  if (FILE_TYPES[file.type]) return FILE_TYPES[file.type];
  const ext = String(file.name || "").split(".").pop().toLowerCase();
  return FILE_EXTENSIONS[ext] || null;
}

export function validateFile(file) {
  if (!file) return "validation.fileRequired";
  if (!fileKind(file)) return "validation.fileType";
  if (file.size > LIMITS.fileMaxMb * 1024 * 1024) return "validation.fileSize";
  if (file.size === 0) return "validation.fileEmpty";
  return null;
}

export function validateDocumentForm({ mode, file, text, title, domain }) {
  const trimmed = String(text || "").trim();
  return clean({
    file: mode === "file" ? validateFile(file) : null,
    text:
      mode === "text"
        ? !trimmed
          ? "validation.textRequired"
          : trimmed.length < LIMITS.textMin
            ? "validation.textShort"
            : String(text).length > LIMITS.textMax
              ? "validation.textLong"
              : null
        : null,
    title: String(title || "").trim().length > LIMITS.titleMax ? "validation.titleLong" : null,
    domain: DOMAINS.includes(domain) ? null : "validation.domainRequired",
  });
}

// 0 = empty, 1 = weak, 2 = medium, 3 = strong
export function passwordStrength(password) {
  if (!password) return 0;
  if (password.length < LIMITS.passwordMin) return 1;
  let points = 0;
  if (password.length >= 12) points += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;
  if (points >= 3) return 3;
  if (points >= 1) return 2;
  return 1;
}

// Maps field errors sent by the backend ({ field, issue }) to form fields.
export function serverFieldErrors(apiError, fieldMap = {}) {
  const result = {};
  for (const d of apiError?.details || []) {
    const field = fieldMap[d.field] || d.field;
    if (field && !result[field]) result[field] = d.issue;
  }
  return result;
}
