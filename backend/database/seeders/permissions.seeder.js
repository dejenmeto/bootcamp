import { pool } from "../../config/db.js";
import { logger } from "../../config/logger.js";

/**
 * Permission catalog. Format: module:action.
 * Extend as new modules land (programs, curriculum, batches, etc.).
 */
const PERMISSIONS = [
  // users
  ["users:read", "users", "read", "View users"],
  ["users:create", "users", "create", "Create users"],
  ["users:update", "users", "update", "Update users"],
  ["users:delete", "users", "delete", "Delete users"],
  ["users:assign_roles", "users", "assign_roles", "Assign roles to users"],

  // roles & permissions
  ["roles:read", "roles", "read", "View roles"],
  ["roles:manage", "roles", "manage", "Create/update roles and permissions"],

  // profile & settings
  ["profile:read", "profile", "read", "View profile"],
  ["profile:update", "profile", "update", "Update profile/settings"],

  // auth (self-service, always allowed but listed for completeness)
  ["auth:me", "auth", "me", "Access own account"],
];

/**
 * Default role → permission mapping.
 * Role codes must exist in `roles` table (seeded in 001).
 */
const ROLE_PERMISSIONS = {
  super_admin: PERMISSIONS.map(([code]) => code), // all
  instructor: ["auth:me", "profile:read", "users:read"],
  mentor: ["auth:me", "profile:read", "users:read"],
  student: ["auth:me", "profile:read"],
  accountant: ["auth:me", "profile:read", "users:read"],
  hr: ["auth:me", "profile:read", "users:read"],
};

export async function seedPermissions() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    for (const [code, module, action, description] of PERMISSIONS) {
      await client.query(
        `INSERT INTO permissions (permission_code, module, action, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (permission_code) DO UPDATE
           SET module = EXCLUDED.module,
               action = EXCLUDED.action,
               description = EXCLUDED.description`,
        [code, module, action, description],
      );
    }

    // Assign permissions to roles
    for (const [roleCode, perms] of Object.entries(ROLE_PERMISSIONS)) {
      const {
        rows: [role],
      } = await client.query("SELECT id FROM roles WHERE role_code = $1", [
        roleCode,
      ]);
      if (!role) {
        logger.warn(
          `[seed] role "${roleCode}" missing, skipping permission assignment`,
        );
        continue;
      }

      for (const permCode of perms) {
        await client.query(
          `INSERT INTO role_permissions (role_id, permission_id)
           SELECT $1, id FROM permissions WHERE permission_code = $2
           ON CONFLICT DO NOTHING`,
          [role.id, permCode],
        );
      }
    }

    await client.query("COMMIT");
    logger.info(`[seed] permissions: ${PERMISSIONS.length} rows, roles mapped`);
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
