import { query } from "../config/db.js";

export const notificationRepository = {
  async create({ userId, notificationType, title, body, linkUrl, metadata }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO notifications
         (user_id, notification_type, title, body, link_url, metadata)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)
       RETURNING *`,
      [
        userId,
        notificationType,
        title,
        body,
        linkUrl ?? null,
        JSON.stringify(metadata ?? {}),
      ],
    );
    return row;
  },

  async createMany(items) {
    if (items.length === 0) return [];
    const rows = [];
    for (const item of items) {
      rows.push(await this.create(item));
    }
    return rows;
  },

  async listForUser(
    userId,
    { unreadOnly = false, limit = 50, offset = 0 } = {},
  ) {
    const where = unreadOnly ? "AND is_read = FALSE" : "";
    const { rows } = await query(
      `SELECT * FROM notifications
        WHERE user_id = $1 ${where}
        ORDER BY created_at DESC
        LIMIT $2 OFFSET $3`,
      [userId, limit, offset],
    );
    return rows;
  },

  async unreadCount(userId) {
    const {
      rows: [row],
    } = await query(
      "SELECT COUNT(*)::int AS n FROM notifications WHERE user_id = $1 AND is_read = FALSE",
      [userId],
    );
    return row.n;
  },

  async markRead(id, userId) {
    const {
      rows: [row],
    } = await query(
      `UPDATE notifications
          SET is_read = TRUE, read_at = NOW()
        WHERE id = $1 AND user_id = $2 AND is_read = FALSE
        RETURNING *`,
      [id, userId],
    );
    return row ?? null;
  },

  async markAllRead(userId) {
    const result = await query(
      `UPDATE notifications
          SET is_read = TRUE, read_at = NOW()
        WHERE user_id = $1 AND is_read = FALSE`,
      [userId],
    );
    return result.rowCount;
  },

  // ---- preferences ----
  async getPreferences(userId) {
    const { rows } = await query(
      "SELECT * FROM notification_preferences WHERE user_id = $1",
      [userId],
    );
    return rows;
  },

  async upsertPreference({
    userId,
    notificationType,
    emailEnabled,
    inAppEnabled,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO notification_preferences
         (user_id, notification_type, email_enabled, in_app_enabled)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, notification_type) DO UPDATE
         SET email_enabled = EXCLUDED.email_enabled,
             in_app_enabled = EXCLUDED.in_app_enabled,
             updated_at = NOW()
       RETURNING *`,
      [userId, notificationType, emailEnabled, inAppEnabled],
    );
    return row;
  },

  async getPreference(userId, notificationType) {
    const {
      rows: [row],
    } = await query(
      "SELECT * FROM notification_preferences WHERE user_id = $1 AND notification_type = $2",
      [userId, notificationType],
    );
    // Default: both on
    return row ?? { email_enabled: true, in_app_enabled: true };
  },

  // ---- email deliveries ----
  async createEmailDelivery({
    notificationId,
    recipientEmail,
    subject,
    provider,
    status,
    externalId,
    error,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO email_deliveries
         (notification_id, recipient_email, subject, provider, external_id, status, error, sent_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, CASE WHEN $6 = 'sent' THEN NOW() ELSE NULL END)
       RETURNING *`,
      [
        notificationId,
        recipientEmail,
        subject,
        provider,
        externalId,
        status,
        error,
      ],
    );
    return row;
  },

  // ---- audit ----
  async listAudit({
    actorId,
    entityType,
    entityId,
    action,
    from,
    to,
    limit = 100,
    offset = 0,
  }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (actorId) {
      conditions.push(`a.actor_user_id = $${i}`);
      values.push(actorId);
      i++;
    }
    if (entityType) {
      conditions.push(`a.entity_type = $${i}`);
      values.push(entityType);
      i++;
    }
    if (entityId) {
      conditions.push(`a.entity_id = $${i}`);
      values.push(entityId);
      i++;
    }
    if (action) {
      conditions.push(`a.action ILIKE $${i}`);
      values.push(`%${action}%`);
      i++;
    }
    if (from) {
      conditions.push(`a.created_at >= $${i}`);
      values.push(from);
      i++;
    }
    if (to) {
      conditions.push(`a.created_at <= $${i}`);
      values.push(to);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         a.*,
         u.email AS actor_email,
         up.first_name, up.last_name
       FROM audit_logs a
       LEFT JOIN users u ON u.id = a.actor_user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );
    return rows;
  },

  async auditCount(filters) {
    const rows = await this.listAudit({ ...filters, limit: 10000 });
    return rows.length;
  },
};
