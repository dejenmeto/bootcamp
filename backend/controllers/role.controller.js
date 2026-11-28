import { roleService } from "../services/role.service.js";
import { asyncHandler } from "../utils/async-handler.js";
import { sendSuccess } from "../utils/api-response.js";

export const roleController = {
  list: asyncHandler(async (_req, res) => {
    const roles = await roleService.list();
    return sendSuccess(res, { data: roles });
  }),

  getById: asyncHandler(async (req, res) => {
    const role = await roleService.getById(req.params.id);
    return sendSuccess(res, { data: role });
  }),

  setPermissions: asyncHandler(async (req, res) => {
    const role = await roleService.setPermissions(
      req.params.id,
      req.body.permissions,
    );
    return sendSuccess(res, { data: role });
  }),
};

export const permissionController = {
  list: asyncHandler(async (_req, res) => {
    const permissions = await roleService.listPermissions();
    return sendSuccess(res, { data: permissions });
  }),
};
