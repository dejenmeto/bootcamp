import { Router } from "express";
import { emailVerificationController } from "../controllers/email-verification.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { loginLimiter } from "../middleware/rate-limiter.js";

const router = Router();

// Public — verify via token
router.get("/verify/:token", emailVerificationController.verify);

// Public — resend by email (rate-limited, no auth needed)
router.post(
  "/resend-by-email",
  loginLimiter,
  emailVerificationController.resendByEmail,
);

// Authenticated — resend for logged-in user
router.post(
  "/resend",
  loginLimiter,
  authenticate,
  emailVerificationController.resend,
);

export default router;
