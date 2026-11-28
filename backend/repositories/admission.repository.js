import { query, withTransaction } from "../config/db.js";

export const admissionRepository = {
  async generateApplicationNumber() {
    // ADM-YYYYMMDD-XXXXXX (random suffix)
    const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
    return `ADM-${ymd}-${suffix}`;
  },

  async create({
    applicant_user_id,
    program_id,
    motivation,
    experience,
    education_details,
    contact_phone,
    submit,
  }) {
    const applicationNumber = await this.generateApplicationNumber();
    const {
      rows: [row],
    } = await query(
      `INSERT INTO program_registrations
         (applicant_user_id, program_id, application_number,
          motivation, experience, education_details, contact_phone,
          submitted_at, status)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7,
               CASE WHEN $8::boolean THEN NOW() ELSE NULL END,
               CASE WHEN $8::boolean THEN 'submitted' ELSE 'draft' END)
       RETURNING *`,
      [
        applicant_user_id,
        program_id,
        applicationNumber,
        motivation,
        experience,
        JSON.stringify(education_details ?? {}),
        contact_phone,
        submit,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         r.*,
         p.name AS program_name,
         p.code AS program_code,
         u.email AS applicant_email,
         up.first_name, up.middle_name, up.last_name,
         b.name AS enrolled_batch_name,
         b.batch_code AS enrolled_batch_code
       FROM program_registrations r
       JOIN programs p ON p.id = r.program_id
       JOIN users u ON u.id = r.applicant_user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN batches b ON b.id = r.enrolled_batch_id
       WHERE r.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findActiveByUserAndProgram(userId, programId) {
    const {
      rows: [row],
    } = await query(
      `SELECT * FROM program_registrations
        WHERE applicant_user_id = $1 AND program_id = $2
          AND status IN ('draft','submitted','under_review','information_requested','approved')`,
      [userId, programId],
    );
    return row ?? null;
  },

  async list({ search, programId, status, limit, offset }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(
        `(r.application_number ILIKE $${i} OR u.email ILIKE $${i} OR up.first_name ILIKE $${i} OR up.last_name ILIKE $${i})`,
      );
      values.push(`%${search}%`);
      i++;
    }
    if (programId) {
      conditions.push(`r.program_id = $${i}`);
      values.push(programId);
      i++;
    }
    if (status) {
      conditions.push(`r.status = $${i}`);
      values.push(status);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*)::int AS total
         FROM program_registrations r
         JOIN users u ON u.id = r.applicant_user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
         ${where}`,
      values,
    );
    const total = countRes.rows[0]?.total ?? 0;

    const { rows } = await query(
      `SELECT
         r.id, r.application_number, r.status, r.submitted_at,
         r.created_at, r.enrolled_batch_id,
         p.name AS program_name,
         p.code AS program_code,
         u.email AS applicant_email,
         up.first_name, up.middle_name, up.last_name,
         b.name AS enrolled_batch_name,
         b.batch_code AS enrolled_batch_code
       FROM program_registrations r
       JOIN programs p ON p.id = r.program_id
       JOIN users u ON u.id = r.applicant_user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN batches b ON b.id = r.enrolled_batch_id
       ${where}
       ORDER BY r.submitted_at DESC NULLS LAST, r.created_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );

    return { rows, total };
  },

  async listMyApplications(userId) {
    const { rows } = await query(
      `SELECT
         r.id, r.application_number, r.status, r.submitted_at, r.created_at,
         p.name AS program_name, p.code AS program_code,
         b.name AS enrolled_batch_name, b.batch_code AS enrolled_batch_code
       FROM program_registrations r
       JOIN programs p ON p.id = r.program_id
       LEFT JOIN batches b ON b.id = r.enrolled_batch_id
       WHERE r.applicant_user_id = $1
       ORDER BY r.created_at DESC`,
      [userId],
    );
    return rows;
  },

  async updateStatus(id, { status, reviewed_by, review_notes }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE program_registrations
          SET status = $2::varchar,
              reviewed_by = COALESCE($3, reviewed_by),
              reviewed_at = CASE WHEN $2::varchar IN ('approved','rejected') THEN NOW() ELSE reviewed_at END,
              review_notes = COALESCE($4, review_notes),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, status, reviewed_by, review_notes],
    );
    return row ?? null;
  },

  async setEnrolledBatch(id, batchId) {
    const {
      rows: [row],
    } = await query(
      `UPDATE program_registrations
          SET status = 'enrolled', enrolled_batch_id = $2, updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, batchId],
    );
    return row ?? null;
  },

  async addReview({ registration_id, reviewer_user_id, decision, comments }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO registration_reviews
         (registration_id, reviewer_user_id, decision, comments)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [registration_id, reviewer_user_id, decision, comments],
    );
    return row;
  },

  async listReviews(registrationId) {
    const { rows } = await query(
      `SELECT
         rr.*,
         u.email AS reviewer_email,
         up.first_name, up.last_name
       FROM registration_reviews rr
       JOIN users u ON u.id = rr.reviewer_user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE rr.registration_id = $1
       ORDER BY rr.decided_at DESC`,
      [registrationId],
    );
    return rows;
  },
};
