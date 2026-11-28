import { passwordResetService } from "../services/password-reset.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";
import { AppError } from "../utils/app-error.js";

export const passwordResetController = {
  forgot: asyncHandler(async (req, res) => {
    await passwordResetService.requestReset(req.body.email);
    // Always return success — prevents email enumeration
    return sendSuccess(res, {
      data: { message: "If that email exists, a reset link has been sent." },
    });
  }),

  validate: asyncHandler(async (req, res) => {
    const result = await passwordResetService.validateToken(req.params.token);
    if (!result) throw AppError.badRequest("Invalid or expired reset link");
    return sendSuccess(res, { data: { valid: true } });
  }),

  reset: asyncHandler(async (req, res) => {
    await passwordResetService.resetPassword(req.body.token, req.body.password);
    return sendSuccess(res, { data: { ok: true } });
  }),
};
