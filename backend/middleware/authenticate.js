import { AppError } from "../utils/app-error.js";
import { verifyAccessToken } from "../utils/token.js";

export function authenticate(req, _res, next) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return next(AppError.unauthorized("Missing access token"));

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(AppError.unauthorized("Invalid or expired access token"));
  }
}
