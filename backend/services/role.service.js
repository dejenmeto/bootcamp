import {
  roleRepository,
  permissionRepository,
} from "../repositories/role.repository.js";
import { AppError } from "../utils/app-error.js";

export const roleService = {
  async list() {
    return roleRepository.list();
  },

  async getById(id) {
    const role = await roleRepository.findById(id);
    if (!role) throw AppError.notFound("Role not found");
    return role;
  },

  async listPermissions() {
    return permissionRepository.list();
  },

  async setPermissions(roleId, permissionCodes) {
    const role = await roleRepository.findById(roleId);
    if (!role) throw AppError.notFound("Role not found");

    if (role.role_code === "super_admin") {
      throw AppError.forbidden("Cannot modify super_admin permissions");
    }

    // Validate all codes exist
    const all = await permissionRepository.list();
    const validCodes = new Set(all.map((p) => p.permission_code));
    const invalid = permissionCodes.filter((c) => !validCodes.has(c));
    if (invalid.length > 0) {
      throw AppError.badRequest("Unknown permission code(s)", invalid);
    }

    await roleRepository.replacePermissions(roleId, permissionCodes);
    return roleRepository.findById(roleId);
  },
};
