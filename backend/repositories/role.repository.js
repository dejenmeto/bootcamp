import { query } from "../config/db.js";

export const roleRepository = {
  async list() {
    const { rows } = await query(
      `SELECT
         r.id, r.role_code, r.name, r.description,
         r.is_system_role, r.status, r.created_at,
         COALESCE(
           (SELECT json_agg(p.permission_code ORDER BY p.permission_code)
              FROM role_permissions rp
              JOIN permissions p ON p.id = rp.permission_id
             WHERE rp.role_id = r.id),
           '[]'::json
         ) AS permissions
       FROM roles r
       ORDER BY
         CASE r.role_code
           WHEN 'super_admin' THEN 1
           WHEN 'instructor' THEN 2
           WHEN 'mentor' THEN 3
           WHEN 'student' THEN 4
           WHEN 'accountant' THEN 5
           WHEN 'hr' THEN 6
           ELSE 99
         END,
         r.name`,
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         r.id, r.role_code, r.name, r.description,
         r.is_system_role, r.status, r.created_at,
         COALESCE(
           (SELECT json_agg(p.permission_code ORDER BY p.permission_code)
              FROM role_permissions rp
              JOIN permissions p ON p.id = rp.permission_id
             WHERE rp.role_id = r.id),
           '[]'::json
         ) AS permissions
       FROM roles r
       WHERE r.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findByCode(code) {
    const {
      rows: [row],
    } = await query(
      "SELECT id, role_code, name FROM roles WHERE role_code = $1",
      [code],
    );
    return row ?? null;
  },

  async replacePermissions(roleId, permissionCodes) {
    // Replace all permissions for a role atomically
    await query("DELETE FROM role_permissions WHERE role_id = $1", [roleId]);
    if (permissionCodes.length === 0) return;

    await query(
      `INSERT INTO role_permissions (role_id, permission_id)
       SELECT $1, id FROM permissions WHERE permission_code = ANY($2::text[])`,
      [roleId, permissionCodes],
    );
  },
};

export const permissionRepository = {
  async list() {
    const { rows } = await query(
      `SELECT id, permission_code, module, action, description
         FROM permissions
        ORDER BY module, action`,
    );
    return rows;
  },
};
