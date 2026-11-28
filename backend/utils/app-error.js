export class AppError extends Error {
  constructor(
    message,
    { status = 500, code = "INTERNAL_ERROR", details } = {},
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, AppError);
  }

  static badRequest(message = "Bad request", details) {
    return new AppError(message, { status: 400, code: "BAD_REQUEST", details });
  }
  static unauthorized(message = "Unauthorized") {
    return new AppError(message, { status: 401, code: "UNAUTHORIZED" });
  }
  static forbidden(message = "Forbidden") {
    return new AppError(message, { status: 403, code: "FORBIDDEN" });
  }
  static notFound(message = "Not found") {
    return new AppError(message, { status: 404, code: "NOT_FOUND" });
  }
  static conflict(message = "Conflict") {
    return new AppError(message, { status: 409, code: "CONFLICT" });
  }
}
