import { userService } from "../services/user.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const userController = {
  list: asyncHandler(async (req, res) => {
    const { data, meta } = await userService.list(req.query);
    return sendSuccess(res, { data, meta });
  }),

  getById: asyncHandler(async (req, res) => {
    const user = await userService.getById(req.params.id);
    return sendSuccess(res, { data: user });
  }),

  create: asyncHandler(async (req, res) => {
    const user = await userService.create(req.body, req.user.sub);
    if (!user) {
      return res.status(500).json({
        error: {
          code: "CREATE_FAILED",
          message: "User created but could not be retrieved",
        },
      });
    }
    return sendSuccess(res, { status: 201, data: user });
  }),

  update: asyncHandler(async (req, res) => {
    const user = await userService.update(req.params.id, req.body);
    return sendSuccess(res, { data: user });
  }),

  delete: asyncHandler(async (req, res) => {
    await userService.delete(req.params.id, req.user.sub);
    return res.status(204).send();
  }),
  updateMyProfile: asyncHandler(async (req, res) => {
    const { first_name, last_name, phone, city, country_code, avatar_file_id } =
      req.body;
    const userId = req.user.sub;

    const { query } = await import("../config/db.js");

    // Update user phone
    if (phone !== undefined) {
      await query("UPDATE users SET phone = $1 WHERE id = $2", [phone, userId]);
    }

    // Update profile details
    const updates = [];
    const values = [];
    let i = 1;

    if (first_name !== undefined) {
      updates.push(`first_name = $${i}`);
      values.push(first_name);
      i++;
    }
    if (last_name !== undefined) {
      updates.push(`last_name = $${i}`);
      values.push(last_name);
      i++;
    }
    if (city !== undefined) {
      updates.push(`city = $${i}`);
      values.push(city);
      i++;
    }
    if (country_code !== undefined) {
      updates.push(`country_code = $${i}`);
      values.push(country_code);
      i++;
    }
    if (avatar_file_id !== undefined) {
      updates.push(`avatar_file_id = $${i}`);
      values.push(avatar_file_id);
      i++;
    }

    if (updates.length > 0) {
      values.push(userId);
      await query(
        `UPDATE user_profiles SET ${updates.join(", ")}, updated_at = NOW() WHERE user_id = $${i}`,
        values,
      );
    }

    return sendSuccess(res, { data: { ok: true } });
  }),
  reactivate: asyncHandler(async (req, res) => {
    await userService.reactivateAccount(req.params.id);
    return sendSuccess(res, { data: { message: "Account reactivated" } });
  }),
  deleteMyAccount: asyncHandler(async (req, res) => {
    await userService.deleteMyAccount(req.user.sub);
    return sendSuccess(res, { data: { message: "Account deleted" } });
  }),
  setRoles: asyncHandler(async (req, res) => {
    const user = await userService.setRoles(
      req.params.id,
      req.body.roles,
      req.user.sub,
    );
    return sendSuccess(res, { data: user });
  }),
};
