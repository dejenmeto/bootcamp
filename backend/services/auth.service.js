import { withTransaction } from "../config/db.js";
import { userRepository } from "../repositories/user.repository.js";
import { authRepository } from "../repositories/auth.repository.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  newFamilyId,
} from "../utils/token.js";
import { AppError } from "../utils/app-error.js";

const REFRESH_DAYS = 7;

function refreshExpiry() {
  return new Date(Date.now() + REFRESH_DAYS * 24 * 60 * 60 * 1000);
}

async function buildAuthPayload(userId) {
  const [user, roles] = await Promise.all([
    userRepository.findById(userId),
    userRepository.findRolesByUserId(userId),
  ]);
  return { user, roles };
}

export const authService = {
  async register({ email, password, firstName, lastName, phone }) {
    const existing = await userRepository.findByEmail(email);
    if (existing) throw AppError.conflict("Email is already registered");

    const passwordHash = await hashPassword(password);

    const user = await withTransaction(async (client) => {
      const created = await userRepository.createWithProfile(
        { email, passwordHash, firstName, lastName, phone },
        client,
      );
      // Set account to pending until email verified
      await client.query(
        `UPDATE users SET account_status = 'pending' WHERE id = $1`,
        [created.id],
      );
      await userRepository.assignRole(created.id, "student", null, client);
      return created;
    });

    // Fire verification email (fire-and-forget)
    (async () => {
      try {
        const { emailVerificationService } =
          await import("./email-verification.service.js");
        await emailVerificationService.sendVerification(user.id);
      } catch (err) {
        console.error("[auth] verification email failed:", err.message);
      }
    })();

    // Issue session — but account is pending; login() will enforce verification
    return this._issueSession({ userId: user.id });
  },

  async login({ email, password, ipAddress }) {
    const user = await userRepository.findByEmail(email);
    if (!user) {
      await authRepository.logLoginAttempt({
        userId: null,
        email,
        ipAddress,
        succeeded: false,
        failureReason: "user_not_found",
      });
      throw AppError.unauthorized("Invalid credentials");
    }

    if (user.account_status !== "active") {
      await authRepository.logLoginAttempt({
        userId: user.id,
        email,
        ipAddress,
        succeeded: false,
        failureReason: `account_${user.account_status}`,
      });

      if (user.account_status === "pending") {
        throw new AppError("Please verify your email before signing in", {
          status: 403,
          code: "EMAIL_NOT_VERIFIED",
        });
      }

      throw AppError.forbidden(
        `Account is ${user.account_status}. Contact support.`,
      );
    }
    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      await authRepository.logLoginAttempt({
        userId: user.id,
        email,
        ipAddress,
        succeeded: false,
        failureReason: "wrong_password",
      });
      throw AppError.unauthorized("Invalid credentials");
    }

    await authRepository.logLoginAttempt({
      userId: user.id,
      email,
      ipAddress,
      succeeded: true,
    });
    await userRepository.setLastLogin(user.id);

    return this._issueSession({ userId: user.id, ipAddress });
  },

  async refresh({ refreshToken, ipAddress }) {
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw AppError.unauthorized("Invalid refresh token");
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await authRepository.findRefreshToken(tokenHash);
    if (!stored) throw AppError.unauthorized("Refresh token not recognised");
    if (stored.revoked_at) {
      // Reuse detected — revoke the whole family
      await authRepository.revokeFamily(stored.family_id);
      throw AppError.unauthorized("Refresh token already used");
    }
    if (new Date(stored.expires_at) < new Date()) {
      throw AppError.unauthorized("Refresh token expired");
    }

    const newRefresh = signRefreshToken({
      sub: stored.user_id,
      familyId: stored.family_id,
    });
    const newHash = hashToken(newRefresh);

    const inserted = await authRepository.createRefreshToken({
      userId: stored.user_id,
      tokenHash: newHash,
      familyId: stored.family_id,
      expiresAt: refreshExpiry(),
      ipAddress,
    });

    await authRepository.revokeRefreshToken(stored.id, inserted.id);

    const { user, roles } = await buildAuthPayload(stored.user_id);
    const accessToken = signAccessToken({ sub: user.id, roles });

    return { accessToken, refreshToken: newRefresh, user, roles };
  },

  async logout({ refreshToken }) {
    if (!refreshToken) return;
    const tokenHash = hashToken(refreshToken);
    const stored = await authRepository.findRefreshToken(tokenHash);
    if (stored && !stored.revoked_at) {
      await authRepository.revokeRefreshToken(stored.id);
    }
  },

  async me(userId) {
    const [user, roles, permissions] = await Promise.all([
      userRepository.findById(userId),
      userRepository.findRolesByUserId(userId),
      userRepository.findPermissionsByUserId(userId),
    ]);
    if (!user) throw AppError.notFound("User not found");
    return { user, roles, permissions };
  },

  async _issueSession({ userId, ipAddress = null }) {
    const session = await this.me(userId);

    const familyId = newFamilyId();
    const refreshToken = signRefreshToken({ sub: userId, familyId });
    const tokenHash = hashToken(refreshToken);

    await authRepository.createRefreshToken({
      userId,
      tokenHash,
      familyId,
      expiresAt: refreshExpiry(),
      ipAddress,
    });

    const accessToken = signAccessToken({ sub: userId, roles: session.roles });

    return { accessToken, refreshToken, ...session };
  },
};
