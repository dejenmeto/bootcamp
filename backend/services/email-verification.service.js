import { query } from "../config/db.js";
import { randomToken, hashToken } from "../utils/token.js";
import { sendEmail } from "../config/email.js";
import { userRepository } from "../repositories/user.repository.js";
import { AppError } from "../utils/app-error.js";

const TOKEN_TTL_HOURS = 24;
const FRONTEND_URL = process.env.FRONTEND_URL ?? "http://localhost:5173";

export const emailVerificationService = {
  async sendVerification(userId) {
    const user = await userRepository.findById(userId);
    if (!user) throw AppError.notFound("User not found");

    if (user.email_verified_at) {
      return { ok: true, alreadyVerified: true };
    }

    const rawToken = randomToken(32);
    const tokenHash = hashToken(rawToken);
    const expiresAt = new Date(Date.now() + TOKEN_TTL_HOURS * 60 * 60 * 1000);

    // Invalidate previous tokens
    await query(
      `UPDATE email_verification_tokens
          SET used_at = NOW()
        WHERE user_id = $1 AND used_at IS NULL`,
      [userId],
    );

    await query(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at)
       VALUES ($1, $2, $3)`,
      [userId, tokenHash, expiresAt],
    );

    const verifyUrl = `${FRONTEND_URL}/verify-email?token=${rawToken}`;

    await sendEmail({
      to: user.email,
      subject: "Verify your EBMS email",
      html: `
        <h2>Welcome to EBMS Bootcamp!</h2>
        <p>Click below to verify your email. This link expires in ${TOKEN_TTL_HOURS} hours.</p>
        <p><a href="${verifyUrl}" style="display:inline-block;padding:10px 20px;background:#1e40af;color:#fff;text-decoration:none;border-radius:6px;">Verify email</a></p>
        <p>Or copy this URL:<br><code>${verifyUrl}</code></p>
      `,
      text: `Verify your email: ${verifyUrl} (expires in ${TOKEN_TTL_HOURS} hours)`,
    });

    return { ok: true };
  },

  async verify(rawToken) {
    const tokenHash = hashToken(rawToken);

    const {
      rows: [row],
    } = await query(
      `SELECT user_id, expires_at
         FROM email_verification_tokens
        WHERE token_hash = $1 AND used_at IS NULL`,
      [tokenHash],
    );

    if (!row) throw AppError.badRequest("Invalid or expired verification link");
    if (new Date(row.expires_at) < new Date()) {
      throw AppError.badRequest("Verification link has expired");
    }

    const { withTransaction } = await import("../config/db.js");
    await withTransaction(async (client) => {
      await client.query(
        `UPDATE users
            SET email_verified_at = NOW(),
                account_status = 'active',
                updated_at = NOW()
          WHERE id = $1`,
        [row.user_id],
      );
      await client.query(
        `UPDATE email_verification_tokens
            SET used_at = NOW()
          WHERE token_hash = $1`,
        [tokenHash],
      );
    });

    return { ok: true };
  },
};
