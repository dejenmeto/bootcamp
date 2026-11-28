import { Router } from "express";
import { passwordResetController } from "../controllers/password-reset.controller.js";
import { validate } from "../middleware/validate.js";
import { loginLimiter } from "../middleware/rate-limiter.js";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "../validators/password-reset.validator.js";

const router = Router();

// Public endpoints — no auth required (that's the point)
router.post(
  "/forgot",
  loginLimiter, // rate limit to prevent abuse
  validate(forgotPasswordSchema),
  passwordResetController.forgot,
);

router.get("/validate/:token", passwordResetController.validate);

router.post(
  "/reset",
  loginLimiter,
  validate(resetPasswordSchema),
  passwordResetController.reset,
);

export default router;
