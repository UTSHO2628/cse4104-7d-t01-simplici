// One error type for the whole API. The error handler turns it into { error: { code, message, details } }.
export class AppError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, details) => new AppError(400, "VALIDATION_ERROR", message, details);
export const unauthorized = (message = "Authentication is required", code = "UNAUTHORIZED") => new AppError(401, code, message);
export const forbidden = (message = "You are not allowed to do this", code = "FORBIDDEN") => new AppError(403, code, message);
export const notFound = (message = "Resource not found") => new AppError(404, "NOT_FOUND", message);
export const conflict = (code, message) => new AppError(409, code, message);
