import { AppError } from "../utils/app-error.js";
import { logger } from "../config/logger.js";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      error: { code: err.code, message: err.message, details: err.details },
    });
  }

  // Postgres unique violation
  if (err.code === "23505") {
    // Try to extract a useful hint from the constraint name
    const constraint = err.constraint ?? "";
    let message = "A record with these values already exists";
    if (constraint.includes("users_email"))
      message = "Email is already registered";
    else if (constraint.includes("programs_code"))
      message = "Program code already exists";
    else if (constraint.includes("batches_batch_code"))
      message = "Batch code already exists";
    else if (constraint.includes("application_number"))
      message = "Application number conflict";
    else if (constraint.includes("lesson_resources"))
      message = "Duplicate resource for this lesson";
    else if (constraint.includes("student_number"))
      message = "Student number already exists";

    return res.status(409).json({
      error: { code: "CONFLICT", message, detail: constraint },
    });
  }

  // Postgres FK violation
  if (err.code === "23503") {
    return res.status(400).json({
      error: {
        code: "INVALID_REFERENCE",
        message: "Referenced record does not exist",
      },
    });
  }

  logger.error("Unhandled error", err);
  return res.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Internal server error" },
  });
}
