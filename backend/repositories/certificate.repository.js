import { query } from "../config/db.js";

export const certificateRepository = {
  // ============ TEMPLATES ============
  async createTemplate({ name, description, template_data, file_id }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO certificate_templates (name, description, template_data, file_id)
       VALUES ($1, $2, COALESCE($3::jsonb, '{}'::jsonb), $4)
       RETURNING *`,
      [name, description, JSON.stringify(template_data ?? {}), file_id],
    );
    return row;
  },

  async listTemplates() {
    const { rows } = await query(
      `SELECT t.*, f.original_name AS file_name
         FROM certificate_templates t
         LEFT JOIN stored_files f ON f.id = t.file_id
        WHERE t.status = 'active'
        ORDER BY t.created_at DESC`,
    );
    return rows;
  },

  async findTemplateById(id) {
    const {
      rows: [row],
    } = await query("SELECT * FROM certificate_templates WHERE id = $1", [id]);
    return row ?? null;
  },

  async updateTemplate(id, { name, description, template_data, status }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE certificate_templates
          SET name = COALESCE($2, name),
              description = COALESCE($3, description),
              template_data = COALESCE($4::jsonb, template_data),
              status = COALESCE($5::varchar, status),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        name,
        description,
        template_data !== undefined ? JSON.stringify(template_data) : null,
        status,
      ],
    );
    return row ?? null;
  },

  async deleteTemplate(id) {
    await query("DELETE FROM certificate_templates WHERE id = $1", [id]);
  },

  // ============ CERTIFICATES ============
  async generateCertificateNumber() {
    const year = new Date().getFullYear();
    const {
      rows: [countRow],
    } = await query(
      `SELECT COUNT(*)::int + 1 AS next FROM certificates WHERE EXTRACT(YEAR FROM issued_at) = $1`,
      [year],
    );
    return `CERT-${year}-${String(countRow.next).padStart(4, "0")}`;
  },

  async generateVerificationCode() {
    // Two-part readable: 8 hex chars + 8 hex chars, dash-separated
    const { randomBytes } = await import("node:crypto");
    const a = randomBytes(4).toString("hex").toUpperCase();
    const b = randomBytes(4).toString("hex").toUpperCase();
    return `${a}-${b}`;
  },

  async createCertificate({
    user_id,
    program_id,
    batch_id,
    template_id,
    certificate_number,
    verification_code,
    issued_by,
    file_id,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO certificates
         (user_id, program_id, batch_id, template_id,
          certificate_number, verification_code,
          issued_by, file_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        user_id,
        program_id,
        batch_id,
        template_id,
        certificate_number,
        verification_code,
        issued_by,
        file_id,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         c.*,
         u.email AS user_email,
         up.first_name, up.middle_name, up.last_name,
         p.name AS program_name, p.code AS program_code,
         b.name AS batch_name, b.batch_code,
         t.name AS template_name
       FROM certificates c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       JOIN programs p ON p.id = c.program_id
       LEFT JOIN batches b ON b.id = c.batch_id
       LEFT JOIN certificate_templates t ON t.id = c.template_id
       WHERE c.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findByVerificationCode(code) {
    const {
      rows: [row],
    } = await query(
      `SELECT
       c.*,
       u.email AS user_email,
       up.first_name, up.middle_name, up.last_name,
       p.name AS program_name, p.code AS program_code
     FROM certificates c
     JOIN users u ON u.id = c.user_id
     LEFT JOIN user_profiles up ON up.user_id = u.id
     JOIN programs p ON p.id = c.program_id
     WHERE c.verification_code = $1`,
      [code],
    );
    return row ?? null;
  },
  async listByUser(userId) {
    const { rows } = await query(
      `SELECT
         c.*,
         p.name AS program_name, p.code AS program_code
       FROM certificates c
       JOIN programs p ON p.id = c.program_id
       WHERE c.user_id = $1
       ORDER BY c.issued_at DESC`,
      [userId],
    );
    return rows;
  },

  async listAll({ search, status, limit = 100, offset = 0 }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(
        `(c.certificate_number ILIKE $${i} OR u.email ILIKE $${i} OR up.first_name ILIKE $${i} OR up.last_name ILIKE $${i})`,
      );
      values.push(`%${search}%`);
      i++;
    }
    if (status) {
      conditions.push(`c.status = $${i}`);
      values.push(status);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         c.*,
         u.email AS user_email,
         up.first_name, up.last_name,
         p.name AS program_name, p.code AS program_code,
         b.name AS batch_name
       FROM certificates c
       JOIN users u ON u.id = c.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       JOIN programs p ON p.id = c.program_id
       LEFT JOIN batches b ON b.id = c.batch_id
       ${where}
       ORDER BY c.issued_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );
    return rows;
  },

  async revoke(id, reason) {
    const {
      rows: [row],
    } = await query(
      `UPDATE certificates
          SET status = 'revoked',
              revoked_at = NOW(),
              revocation_reason = $2
        WHERE id = $1 AND status = 'issued'
        RETURNING *`,
      [id, reason],
    );
    return row ?? null;
  },

  async hasIssued(userId, programId) {
    const {
      rows: [row],
    } = await query(
      `SELECT id FROM certificates
        WHERE user_id = $1 AND program_id = $2 AND status = 'issued'`,
      [userId, programId],
    );
    return row ?? null;
  },
};
