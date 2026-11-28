import { profileService } from "../services/profile.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const profileController = {
  getPublic: asyncHandler(async (_req, res) => {
    const profile = await profileService.getPublic();
    return sendSuccess(res, { data: profile });
  }),

  get: asyncHandler(async (_req, res) => {
    const profile = await profileService.get();
    return sendSuccess(res, { data: profile });
  }),

  update: asyncHandler(async (req, res) => {
    const profile = await profileService.update(req.body);
    return sendSuccess(res, { data: profile });
  }),
};
