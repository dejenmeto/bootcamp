import { AppError } from "../utils/app-error.js";

export const authorize =
  (...allowedRoles) =>
  (req, _res, next) => {
    const userRoles = req.user?.roles ?? [];
    if (!userRoles.some((r) => allowedRoles.includes(r))) {
      return next(AppError.forbidden("Insufficient permissions"));
    }
    next();
  };
