import { query } from "../config/db.js";
import { randomToken, hashToken } from "../utils/token.js";
import { hashPassword } from "../utils/password.js";
import { sendEmail } from "../config/email.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

const TOKEN_TTL_MINUTES = 60;
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";

export const passwordResetService = {
  async requestReset(email) {
    const user = await userRepository.findByEmail(email);

    // Do NOT reveal whether email exists (prevents enumeration)
    if (!user) {
      console.log(`[password-reset] no user for ${email} — silently ignoring`);
      return { ok: true };
    }

    const rawToken = randomToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_MINUTES * 60 * 1000);

    // Invalidate previous unused reset tokens for this user
    await query(
      `UPDATE password_reset_tokens
          SET used_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL`,
      [user.id],
    );

    await query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [user.id, tokenHash, expiresAt],
    );

    const resetUrl = `${FRONTEND_URL}/reset-password?token=${rawToken}`;

    try {
      await sendEmail({
        to: email,
        subject: "Reset your EBMS password",
        html: `
          <h2>Reset your password</h2>
          <p>Click the link below to set a new password. This link expires in ${TOKEN_TTL_MINUTES} minutes.</p>
          <p><a href="${resetUrl}" style="display:inline-block;padding:10px 20px;background:#1e40af;color:#fff;text-decoration:none;border-radius:6px;">Reset password</a></p>
          <p>Or copy this URL into your browser:<br><code>${resetUrl}</code></p>
          <p>If you didn't request this, you can safely ignore this email.</p>
        `,
        text: `Reset your password: ${resetUrl} (expires in ${TOKEN_TTL_MINUTES} minutes)`,
      });
    } catch (err) {
      console.error("[password-reset] email send failed:", err.message);
      throw AppError.badRequest("Could not send reset email. Try again later.");
    }

    return { ok: true };
  },

  async validateToken(rawToken) {
    const tokenHash = hashToken(rawToken);
    const {
      rows: [row],
    } = await query(
      `SELECT user_id, expires_at
         FROM password_reset_tokens
        WHERE token_hash = $1 AND used_at IS NULL`,
      [tokenHash],
    );

    if (!row) return null;
    if (new Date(row.expires_at) < new Date()) return null;
    return { userId: row.user_id };
  },

  async resetPassword(rawToken, newPassword) {
    const valid = await this.validateToken(rawToken);
    if (!valid) throw AppError.badRequest("Invalid or expired reset link");

    const passwordHash = await hashPassword(newPassword);
    const tokenHash = hashToken(rawToken);

    // Update password + invalidate token in one transaction
    const { withTransaction } = await import("../config/db.js");
    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users
            SET password_hash = $2,
                password_changed_at = NOW(),
                must_change_password = FALSE,
                updated_at = NOW()
          WHERE id = $1`,
        [valid.userId, passwordHash],
      );

      await client.query(
        `UPDATE password_reset_tokens
            SET used_at = NOW()
          WHERE token_hash = $1`,
        [tokenHash],
      );

      // Revoke all refresh tokens (log out everywhere)
      await client.query(
        "UPDATE refresh_tokens SET revoked_at = NOW() WHERE user_id = $1 AND revoked_at IS NULL",
        [valid.userId],
      );
    });

    return { ok: true };
  },
};
