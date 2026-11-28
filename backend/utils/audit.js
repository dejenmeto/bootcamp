import { query } from "../config/db.js";
import { logger } from "../config/logger.js";

/**
 * Log an audit event. Fire-and-forget — never blocks the caller.
 *
 * Usage:
 *   auditLog(req, 'invoice.create', 'invoice', invoice.id, null, invoice);
 *   auditLog(req, 'user.suspend', 'user', userId, beforeUser, afterUser);
 */
export function auditLog(req, action, entityType, entityId, before, after) {
  setImmediate(async () => {
    try {
      await query(
        `INSERT INTO audit_logs
           (actor_user_id, action, entity_type, entity_id, before, after, ip_address, user_agent)
         VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, $7, $8)`,
        [
          req?.user?.sub ?? null,
          action,
          entityType,
          entityId ?? null,
          before ? JSON.stringify(before) : null,
          after ? JSON.stringify(after) : null,
          req?.ip ?? null,
          req?.headers?.["user-agent"] ?? null,
        ],
      );
    } catch (err) {
      logger.error("[audit] failed to write log:", err.message);
    }
  });
}
