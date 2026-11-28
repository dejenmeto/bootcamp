import { query } from "../config/db.js";

const PROFILE_COLUMNS = `
  p.first_name, p.middle_name, p.last_name, p.display_name,
  p.avatar_file_id, p.city, p.region, p.country_code
`;

const USER_COLUMNS = `
  u.id, u.email, u.phone, u.account_status, u.last_login_at,
  u.created_at, u.updated_at
`;

export const userRepository = {
  // ----- existing methods (used by auth) -----
  async findByEmail(email) {
    const {
      rows: [row],
    } = await query(
      "SELECT id, email, password_hash, account_status FROM users WHERE LOWER(email) = LOWER($1)",
      [email],
    );
    return row ?? null;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT ${USER_COLUMNS}, ${PROFILE_COLUMNS}
         FROM users u
         LEFT JOIN user_profiles p ON p.user_id = u.id
        WHERE u.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findRolesByUserId(userId) {
    const { rows } = await query(
      `SELECT r.role_code
         FROM user_roles ur
         JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = $1
        ORDER BY r.role_code`,
      [userId],
    );
    return rows.map((r) => r.role_code);
  },

  async findPermissionsByUserId(userId) {
    const { rows } = await query(
      `SELECT DISTINCT p.permission_code
         FROM user_roles ur
         JOIN role_permissions rp ON rp.role_id = ur.role_id
         JOIN permissions p ON p.id = rp.permission_id
        WHERE ur.user_id = $1`,
      [userId],
    );
    return rows.map((r) => r.permission_code);
  },

  async createWithProfile(
    { email, passwordHash, firstName, lastName, phone = null },
    client,
  ) {
    const runner = client ?? { query };
    const {
      rows: [user],
    } = await runner.query(
      `INSERT INTO users (email, password_hash, phone, account_status)
       VALUES ($1, $2, $3, 'active')
       RETURNING id, email, account_status, created_at`,
      [email, passwordHash, phone],
    );
    await runner.query(
      `INSERT INTO user_profiles (user_id, first_name, last_name)
       VALUES ($1, $2, $3)`,
      [user.id, firstName, lastName],
    );
    return user;
  },

  async assignRole(userId, roleCode, assignedBy = null, client) {
    const runner = client ?? { query };
    await runner.query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       SELECT $1, id, $3 FROM roles WHERE role_code = $2
       ON CONFLICT DO NOTHING`,
      [userId, roleCode, assignedBy],
    );
  },

  async setLastLogin(userId) {
    await query("UPDATE users SET last_login_at = NOW() WHERE id = $1", [
      userId,
    ]);
  },

  async setPasswordHash(userId, passwordHash) {
    await query(
      `UPDATE users
          SET password_hash = $2,
              password_changed_at = NOW(),
              must_change_password = FALSE,
              updated_at = NOW()
        WHERE id = $1`,
      [userId, passwordHash],
    );
  },

  // ----- new: admin list / search / filter -----
  async list({ search, roleCode, status, limit, offset }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(
        `(u.email ILIKE $${i} OR p.first_name ILIKE $${i} OR p.last_name ILIKE $${i})`,
      );
      values.push(`%${search}%`);
      i++;
    }
    if (status) {
      conditions.push(`u.account_status = $${i}`);
      values.push(status);
      i++;
    }
    if (roleCode) {
      conditions.push(
        `EXISTS (SELECT 1 FROM user_roles ur
                  JOIN roles r ON r.id = ur.role_id
                 WHERE ur.user_id = u.id AND r.role_code = $${i})`,
      );
      values.push(roleCode);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countQuery = `
      SELECT COUNT(*)::int AS total
        FROM users u
        LEFT JOIN user_profiles p ON p.user_id = u.id
        ${where}
    `;
    const countResult = await query(countQuery, values);
    const total = countResult.rows[0]?.total ?? 0;

    const listValues = [...values, limit, offset];
    const { rows } = await query(
      `SELECT
         ${USER_COLUMNS},
         ${PROFILE_COLUMNS},
         COALESCE(
           (SELECT json_agg(r.role_code ORDER BY r.role_code)
              FROM user_roles ur
              JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = u.id),
           '[]'::json
         ) AS roles
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       ${where}
       ORDER BY u.created_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      listValues,
    );

    return { rows, total };
  },

  // ----- new: full detail -----
  async findDetailById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         ${USER_COLUMNS},
         ${PROFILE_COLUMNS},
         COALESCE(
           (SELECT json_agg(r.role_code ORDER BY r.role_code)
              FROM user_roles ur
              JOIN roles r ON r.id = ur.role_id
             WHERE ur.user_id = u.id),
           '[]'::json
         ) AS roles,
         COALESCE(
           (SELECT json_agg(DISTINCT p.permission_code ORDER BY p.permission_code)
              FROM user_roles ur
              JOIN role_permissions rp ON rp.role_id = ur.role_id
              JOIN permissions p ON p.id = rp.permission_id
             WHERE ur.user_id = u.id),
           '[]'::json
         ) AS permissions
       FROM users u
       LEFT JOIN user_profiles p ON p.user_id = u.id
       WHERE u.id = $1`,
      [id],
    );
    return row ?? null;
  },

  // ----- new: admin update -----
  async updateAdmin(id, { email, phone, account_status, profile }) {
    const updates = [];
    const values = [];
    let i = 1;

    if (email !== undefined) {
      updates.push(`email = $${i}`);
      values.push(email);
      i++;
    }
    if (phone !== undefined) {
      updates.push(`phone = $${i}`);
      values.push(phone);
      i++;
    }
    if (account_status !== undefined) {
      updates.push(`account_status = $${i}`);
      values.push(account_status);
      i++;
    }
    if (updates.length > 0) {
      updates.push(`updated_at = NOW()`);
      values.push(id);
      await query(
        `UPDATE users SET ${updates.join(", ")} WHERE id = $${i}`,
        values,
      );
    }

    if (profile) {
      const profileFields = [
        "first_name",
        "middle_name",
        "last_name",
        "display_name",
        "city",
        "region",
        "country_code",
        "phone",
      ];
      const pUpdates = [];
      const pValues = [];
      let j = 1;
      for (const key of profileFields) {
        if (profile[key] !== undefined) {
          pUpdates.push(`${key} = $${j}`);
          pValues.push(profile[key]);
          j++;
        }
      }
      if (pUpdates.length > 0) {
        pUpdates.push(`updated_at = NOW()`);
        pValues.push(id);
        await query(
          `UPDATE user_profiles SET ${pUpdates.join(", ")} WHERE user_id = $${j}`,
          pValues,
        );
      }
    }

    return this.findDetailById(id);
  },
  // another deleter
  async deleteAccount(userId) {
    // 1. Disable the account
    await query(
      `UPDATE users SET account_status = 'disabled', updated_at = NOW() WHERE id = $1`,
      [userId],
    );

    // 2. Revoke all sessions
    await query(
      `UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL`,
      [userId],
    );

    // 3. Anonymize profile (optional, keeps historical data for invoices but hides PII)
    await query(
      `UPDATE user_profiles 
          SET first_name = 'Deleted', last_name = 'User', city = NULL, country_code = NULL, updated_at = NOW() 
        WHERE user_id = $1`,
      [userId],
    );
  },
  // ----- new: delete (hard) -----
  async deleteById(id) {
    await query("DELETE FROM users WHERE id = $1", [id]);
  },

  // ----- new: replace all roles atomically -----
  async replaceRoles(userId, roleCodes, assignedBy = null) {
    await query("DELETE FROM user_roles WHERE user_id = $1", [userId]);
    if (roleCodes.length === 0) return;
    await query(
      `INSERT INTO user_roles (user_id, role_id, assigned_by)
       SELECT $1, id, $3 FROM roles WHERE role_code = ANY($2::text[])
       ON CONFLICT DO NOTHING`,
      [userId, roleCodes, assignedBy],
    );
  },
};
