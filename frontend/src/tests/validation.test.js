import { describe, expect, it } from "vitest";
import {
  fileKind,
  isEmail,
  passwordStrength,
  serverFieldErrors,
  validateDocumentForm,
  validateFile,
  validateLogin,
  validatePasswordChange,
  validateRegister,
} from "../utils/validation.js";

const file = (name, type, size = 1000) => ({ name, type, size });

describe("email format", () => {
  it("accepts normal addresses and rejects wrong ones", () => {
    expect(isEmail("rahim@simplici.test")).toBe(true);
    expect(isEmail(" nusrat@example.com ")).toBe(true);
    for (const bad of ["", "rahim", "rahim@", "@x.com", "a@b", "a b@c.com"]) expect(isEmail(bad)).toBe(false);
  });
});

describe("login form", () => {
  it("requires both fields", () => {
    expect(validateLogin({ email: "", password: "" })).toEqual({ email: "validation.emailRequired", password: "validation.passwordRequired" });
  });
  it("checks the email format", () => {
    expect(validateLogin({ email: "wrong", password: "x" })).toEqual({ email: "validation.emailInvalid" });
  });
  it("passes valid input", () => {
    expect(validateLogin({ email: "a@b.co", password: "x" })).toEqual({});
  });
});

describe("registration form", () => {
  const ok = { name: "Rahim Uddin", email: "rahim@example.com", password: "Password@123", confirm: "Password@123", consent: true };
  it("passes valid input", () => expect(validateRegister(ok)).toEqual({}));
  it("rejects a short name, a short password and a mismatch", () => {
    expect(validateRegister({ ...ok, name: "R" }).name).toBe("validation.nameShort");
    expect(validateRegister({ ...ok, password: "short", confirm: "short" }).password).toBe("validation.passwordShort");
    expect(validateRegister({ ...ok, confirm: "Password@124" }).confirm).toBe("validation.passwordMismatch");
  });
  it("rejects a password longer than 72 characters (bcrypt limit)", () => {
    const long = "a".repeat(73);
    expect(validateRegister({ ...ok, password: long, confirm: long }).password).toBe("validation.passwordLong");
  });
  it("requires the AI processing consent", () => {
    expect(validateRegister({ ...ok, consent: false }).consent).toBe("validation.consentRequired");
  });
});

describe("password change", () => {
  it("requires a new password different from the current one", () => {
    expect(validatePasswordChange({ current: "Password@123", next: "Password@123", confirm: "Password@123" }).next).toBe("validation.newPasswordSame");
  });
  it("passes valid input", () => {
    expect(validatePasswordChange({ current: "old-password", next: "New@Password1", confirm: "New@Password1" })).toEqual({});
  });
});

describe("document upload", () => {
  it("knows the accepted file types", () => {
    expect(fileKind(file("a.pdf", "application/pdf"))).toBe("pdf");
    expect(fileKind(file("a.PNG", ""))).toBe("image");
    expect(fileKind(file("a.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))).toBe(null);
  });
  it("rejects wrong types, empty and too large files", () => {
    expect(validateFile(file("a.exe", "application/x-msdownload"))).toBe("validation.fileType");
    expect(validateFile(file("a.pdf", "application/pdf", 0))).toBe("validation.fileEmpty");
    expect(validateFile(file("a.pdf", "application/pdf", 11 * 1024 * 1024))).toBe("validation.fileSize");
    expect(validateFile(file("a.pdf", "application/pdf", 2 * 1024 * 1024))).toBe(null);
  });
  it("requires a domain and enough pasted text", () => {
    expect(validateDocumentForm({ mode: "text", text: "short", domain: "" })).toEqual({
      text: "validation.textShort",
      domain: "validation.domainRequired",
    });
    expect(validateDocumentForm({ mode: "text", text: "Applications must be submitted by 30 November.", domain: "policy" })).toEqual({});
    expect(validateDocumentForm({ mode: "file", file: null, domain: "academic" })).toEqual({ file: "validation.fileRequired" });
  });
  it("limits the title to 200 characters", () => {
    expect(validateDocumentForm({ mode: "file", file: file("a.pdf", "application/pdf"), title: "x".repeat(201), domain: "academic" }).title).toBe("validation.titleLong");
  });
});

describe("password strength", () => {
  it("grows with length and variety", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("abc")).toBe(1);
    expect(passwordStrength("abcdefgh")).toBe(1);
    expect(passwordStrength("abcdefg1")).toBe(2);
    expect(passwordStrength("Password@123")).toBe(3);
  });
});

describe("server field errors", () => {
  it("maps backend details to form fields", () => {
    const err = { details: [{ field: "email", issue: "Enter a valid email address" }, { field: "email", issue: "second" }] };
    expect(serverFieldErrors(err)).toEqual({ email: "Enter a valid email address" });
  });
});
