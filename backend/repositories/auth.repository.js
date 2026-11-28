import { query } from "../config/db.js";

export const authRepository = {
  async createRefreshToken({
    userId,
    tokenHash,
    familyId,
    expiresAt,
    ipAddress,
    deviceInfo = {},
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO refresh_tokens (user_id, token_hash, family_id, expires_at, ip_address, device_info)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [userId, tokenHash, familyId, expiresAt, ipAddress, deviceInfo],
    );
    return row;
  },

  async findRefreshToken(tokenHash) {
    const {
      rows: [row],
    } = await query(
      `SELECT id, user_id, family_id, expires_at, revoked_at, replaced_by_token_id
         FROM refresh_tokens WHERE token_hash = $1`,
      [tokenHash],
    );
    return row ?? null;
  },

  async revokeRefreshToken(id, replacedByTokenId = null) {
    await query(
      `UPDATE refresh_tokens
          SET revoked_at = NOW(),
              replaced_by_token_id = COALESCE($2, replaced_by_token_id)
        WHERE id = $1 AND revoked_at IS NULL`,
      [id, replacedByTokenId],
    );
  },

  async revokeFamily(familyId) {
    await query(
      "UPDATE refresh_tokens SET revoked_at = NOW() WHERE family_id = $1 AND revoked_at IS NULL",
      [familyId],
    );
  },

  async logLoginAttempt({
    userId,
    email,
    ipAddress,
    succeeded,
    failureReason = null,
  }) {
    await query(
      `INSERT INTO login_attempts (user_id, email_attempted, ip_address, succeeded, failure_reason)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, email, ipAddress, succeeded, failureReason],
    );
  },
};
