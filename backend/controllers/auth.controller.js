import { authService } from "../services/auth.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const authController = {
  register: asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    return sendSuccess(res, { status: 201, data: result });
  }),

  login: asyncHandler(async (req, res) => {
    const result = await authService.login({
      ...req.body,
      ipAddress: req.ip,
    });
    return sendSuccess(res, { data: result });
  }),

  refresh: asyncHandler(async (req, res) => {
    const result = await authService.refresh({
      refreshToken: req.body.refreshToken,
      ipAddress: req.ip,
    });
    return sendSuccess(res, { data: result });
  }),

  logout: asyncHandler(async (req, res) => {
    await authService.logout({ refreshToken: req.body?.refreshToken });
    return res.status(204).send();
  }),

  me: asyncHandler(async (req, res) => {
    const result = await authService.me(req.user.sub);
    return sendSuccess(res, { data: result });
  }),
};
