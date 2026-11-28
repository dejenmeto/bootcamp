import { AppError } from "../utils/app-error.js";

export const validate =
  (schema, source = "body") =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        path: i.path.join("."),
        message: i.message,
      }));
      return next(AppError.badRequest("Validation failed", details));
    }

    if (source === "body") {
      req.body = result.data;
    } else if (source === "query") {
      // req.query is a read-only getter in Express 4 — mutate in place
      for (const key of Object.keys(req.query)) delete req.query[key];
      Object.assign(req.query, result.data);
    } else if (source === "params") {
      for (const key of Object.keys(req.params)) delete req.params[key];
      Object.assign(req.params, result.data);
    }

    next();
  };
