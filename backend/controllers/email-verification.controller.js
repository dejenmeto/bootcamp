import { emailVerificationService } from "../services/email-verification.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

export const emailVerificationController = {
  verify: asyncHandler(async (req, res) => {
    await emailVerificationService.verify(req.params.token);
    return sendSuccess(res, { data: { verified: true } });
  }),

  resend: asyncHandler(async (req, res) => {
    // req.user from authenticate middleware
    await emailVerificationService.sendVerification(req.user.sub);
    return sendSuccess(res, { data: { ok: true } });
  }),
  resendByEmail: asyncHandler(async (req, res) => {
    const { email } = req.body;
    if (!email) throw AppError.badRequest("Email required");
    const { userRepository } =
      await import("../repositories/user.repository.js");
    const user = await userRepository.findByEmail(email);
    // Silent success even if user doesn't exist (prevents enumeration)
    if (user && !user.email_verified_at) {
      await emailVerificationService.sendVerification(user.id);
    }
    return sendSuccess(res, { data: { ok: true } });
  }),
};
