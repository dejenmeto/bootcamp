import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";
import { hashPassword } from "../utils/password.js";
import { withTransaction } from "../config/db.js";

const VALID_ROLES = new Set([
  "super_admin",
  "instructor",
  "mentor",
  "student",
  "accountant",
  "hr",
]);

export const userService = {
  async list(query) {
    const { search, roleCode, status } = query;
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const offset = (page - 1) * limit;

    if (roleCode && !VALID_ROLES.has(roleCode)) {
      throw AppError.badRequest("Unknown role_code filter");
    }

    const { rows, total } = await userRepository.list({
      search: search?.trim() || null,
      roleCode: roleCode || null,
      status: status || null,
      limit,
      offset,
    });

    return {
      data: rows,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  },

  async getById(id) {
    const user = await userRepository.findDetailById(id);
    if (!user) throw AppError.notFound("User not found");
    return user;
  },

  async update(id, patch) {
    const existing = await userRepository.findById(id);
    if (!existing) throw AppError.notFound("User not found");

    return userRepository.updateAdmin(id, {
      email: patch.email,
      phone: patch.phone,
      account_status: patch.account_status,
      profile: patch.profile,
    });
  },

  async delete(id, currentUserId) {
    if (id === currentUserId) {
      throw AppError.forbidden("You cannot delete your own account");
    }
    const existing = await userRepository.findById(id);
    if (!existing) throw AppError.notFound("User not found");
    await userRepository.deleteById(id);
  },
  async deleteMyAccount(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    await userRepository.deleteAccount(userId);
    return { ok: true };
  },
  async setRoles(id, roleCodes, currentUserId) {
    const existing = await userRepository.findById(id);
    if (!existing) throw AppError.notFound("User not found");

    for (const code of roleCodes) {
      if (!VALID_ROLES.has(code)) {
        throw AppError.badRequest(`Unknown role: ${code}`);
      }
    }

    // Prevent removing the last super_admin
    const currentRoles = await userRepository.findRolesByUserId(id);
    const wasSuperAdmin = currentRoles.includes("super_admin");
    const willBeSuperAdmin = roleCodes.includes("super_admin");

    if (wasSuperAdmin && !willBeSuperAdmin) {
      const { rows } = await (
        await import("../config/db.js")
      ).query(
        `SELECT COUNT(*)::int AS n
           FROM user_roles ur
           JOIN roles r ON r.id = ur.role_id
          WHERE r.role_code = 'super_admin'`,
      );
      if ((rows[0]?.n ?? 0) <= 1) {
        throw AppError.forbidden("Cannot remove the last super_admin");
      }
    }

    await userRepository.replaceRoles(id, roleCodes, currentUserId);
    return this.getById(id);
  },
  async reactivateAccount(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    const { query } = await import("../config/db.js");

    // 1. Set status back to active
    await query(
      `UPDATE users SET account_status = 'active', updated_at = NOW() WHERE id = $1`,
      [userId],
    );

    // 2. (Optional) Note that their profile name was anonymized to "Deleted User"
    // If you want to let the admin rename them, they can do it via the edit profile UI.

    return { ok: true };
  },
  async create(
    { email, password, firstName, lastName, phone, roleCodes = ["student"] },
    currentUserId,
  ) {
    const existing = await userRepository.findByEmail(email);
    if (existing) throw AppError.conflict("Email is already registered");

    for (const code of roleCodes) {
      if (!VALID_ROLES.has(code)) {
        throw AppError.badRequest(`Unknown role: ${code}`);
      }
    }

    const passwordHash = await hashPassword(password);

    // 1. Do the inserts inside a transaction, return only the ID
    const newUserId = await withTransaction(async (client) => {
      const created = await userRepository.createWithProfile(
        { email, passwordHash, firstName, lastName, phone },
        client,
      );
      for (const code of roleCodes) {
        await userRepository.assignRole(
          created.id,
          code,
          currentUserId,
          client,
        );
      }
      return created.id;
    });

    // 2. Fetch full detail AFTER the transaction commits
    return userRepository.findDetailById(newUserId);
  },
};
