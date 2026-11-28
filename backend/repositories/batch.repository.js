import { query, withTransaction } from "../config/db.js";

export const batchRepository = {
  async list({ search, programId, status, year, limit, offset }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(`(b.name ILIKE $${i} OR b.batch_code ILIKE $${i})`);
      values.push(`%${search}%`);
      i++;
    }
    if (programId) {
      conditions.push(`b.program_id = $${i}`);
      values.push(programId);
      i++;
    }
    if (status) {
      conditions.push(`b.status = $${i}`);
      values.push(status);
      i++;
    }
    if (year) {
      conditions.push(`b.batch_year = $${i}`);
      values.push(year);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countRes = await query(
      `SELECT COUNT(*)::int AS total FROM batches b ${where}`,
      values,
    );
    const total = countRes.rows[0]?.total ?? 0;

    const { rows } = await query(
      `SELECT
         b.*,
         p.name AS program_name,
         p.code AS program_code,
         cv.title AS curriculum_title,
         cv.version_number AS curriculum_version_number,
         (SELECT COUNT(*)::int FROM batch_enrollments be
            WHERE be.batch_id = b.id AND be.status = 'active') AS student_count,
         COALESCE(
           (SELECT json_agg(json_build_object(
                     'user_id', bsa.user_id,
                     'assignment_type', bsa.assignment_type,
                     'email', u.email,
                     'first_name', up.first_name,
                     'last_name', up.last_name))
              FROM batch_staff_assignments bsa
              JOIN users u ON u.id = bsa.user_id
              LEFT JOIN user_profiles up ON up.user_id = u.id
             WHERE bsa.batch_id = b.id AND bsa.status = 'active'),
           '[]'::json
         ) AS staff
       FROM batches b
       JOIN programs p ON p.id = b.program_id
       JOIN curriculum_versions cv ON cv.id = b.curriculum_version_id
       ${where}
       ORDER BY b.created_at DESC
       LIMIT $${i} OFFSET $${i + 1}`,
      [...values, limit, offset],
    );

    return { rows, total };
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         b.*,
         p.name AS program_name,
         p.code AS program_code,
         cv.title AS curriculum_title,
         cv.version_number AS curriculum_version_number,
         (SELECT COUNT(*)::int FROM batch_enrollments be
            WHERE be.batch_id = b.id AND be.status = 'active') AS student_count,
         COALESCE(
           (SELECT json_agg(json_build_object(
                     'id', bsa.id,
                     'user_id', bsa.user_id,
                     'assignment_type', bsa.assignment_type,
                     'email', u.email,
                     'first_name', up.first_name,
                     'last_name', up.last_name))
              FROM batch_staff_assignments bsa
              JOIN users u ON u.id = bsa.user_id
              LEFT JOIN user_profiles up ON up.user_id = u.id
             WHERE bsa.batch_id = b.id AND bsa.status = 'active'),
           '[]'::json
         ) AS staff
       FROM batches b
       JOIN programs p ON p.id = b.program_id
       JOIN curriculum_versions cv ON cv.id = b.curriculum_version_id
       WHERE b.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findByCode(code) {
    const {
      rows: [row],
    } = await query("SELECT id FROM batches WHERE batch_code = $1", [code]);
    return row ?? null;
  },

  async create({
    program_id,
    curriculum_version_id,
    name,
    batch_code,
    batch_year,
    start_date,
    end_date,
    enrollment_limit,
    delivery_mode,
    created_by,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO batches
         (program_id, curriculum_version_id, name, batch_code, batch_year,
          start_date, end_date, enrollment_limit, delivery_mode, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::varchar, 'hybrid'), $10)
       RETURNING *`,
      [
        program_id,
        curriculum_version_id,
        name,
        batch_code,
        batch_year,
        start_date,
        end_date,
        enrollment_limit,
        delivery_mode,
        created_by,
      ],
    );
    return row;
  },

  async update(
    id,
    {
      name,
      batch_code,
      batch_year,
      start_date,
      end_date,
      enrollment_limit,
      delivery_mode,
      status,
    },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE batches
          SET name = COALESCE($2, name),
              batch_code = COALESCE($3, batch_code),
              batch_year = COALESCE($4, batch_year),
              start_date = COALESCE($5, start_date),
              end_date = COALESCE($6, end_date),
              enrollment_limit = COALESCE($7, enrollment_limit),
              delivery_mode = COALESCE($8::varchar, delivery_mode),
              status = COALESCE($9::varchar, status),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        name,
        batch_code,
        batch_year,
        start_date,
        end_date,
        enrollment_limit,
        delivery_mode,
        status,
      ],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM batches WHERE id = $1", [id]);
  },

  // ----- enrollments -----
  async listEnrollments(batchId) {
    const { rows } = await query(
      `SELECT
         be.id, be.user_id, be.enrolled_at, be.status, be.completed_at,
         u.email, u.account_status,
         up.first_name, up.middle_name, up.last_name, up.display_name
       FROM batch_enrollments be
       JOIN users u ON u.id = be.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE be.batch_id = $1
       ORDER BY be.enrolled_at DESC`,
      [batchId],
    );
    return rows;
  },

  async findActiveEnrollment(batchId, userId) {
    const {
      rows: [row],
    } = await query(
      `SELECT id FROM batch_enrollments
        WHERE batch_id = $1 AND user_id = $2 AND status = 'active'`,
      [batchId, userId],
    );
    return row ?? null;
  },

  async findEnrollmentById(enrollmentId) {
    const {
      rows: [row],
    } = await query("SELECT * FROM batch_enrollments WHERE id = $1", [
      enrollmentId,
    ]);
    return row ?? null;
  },

  async createEnrollment(batchId, userId, addedBy) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO batch_enrollments (batch_id, user_id, added_by)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [batchId, userId, addedBy],
    );
    return row;
  },

  async setEnrollmentStatus(enrollmentId, status) {
    const completedAt = status === "completed" ? new Date() : null;
    const {
      rows: [row],
    } = await query(
      `UPDATE batch_enrollments
          SET status = $2::varchar,
              completed_at = CASE WHEN $2::varchar = 'completed' THEN COALESCE(completed_at, NOW()) ELSE completed_at END
        WHERE id = $1
        RETURNING *`,
      [enrollmentId, status],
    );
    return row ?? null;
  },

  async countActiveEnrollments(batchId) {
    const {
      rows: [row],
    } = await query(
      `SELECT COUNT(*)::int AS n FROM batch_enrollments
        WHERE batch_id = $1 AND status = 'active'`,
      [batchId],
    );
    return row.n;
  },

  // ----- staff -----
  async listStaff(batchId) {
    const { rows } = await query(
      `SELECT
         bsa.id, bsa.user_id, bsa.assignment_type, bsa.assigned_at,
         bsa.status, u.email,
         up.first_name, up.middle_name, up.last_name
       FROM batch_staff_assignments bsa
       JOIN users u ON u.id = bsa.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE bsa.batch_id = $1 AND bsa.status = 'active'
       ORDER BY bsa.assignment_type, bsa.assigned_at`,
      [batchId],
    );
    return rows;
  },

  async assignStaff(batchId, userId, assignmentType, assignedBy) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO batch_staff_assignments
         (batch_id, user_id, assignment_type, assigned_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [batchId, userId, assignmentType, assignedBy],
    );
    return row;
  },

  async endStaffAssignment(batchId, assignmentId) {
    const {
      rows: [row],
    } = await query(
      `UPDATE batch_staff_assignments
          SET status = 'ended', ended_at = NOW()
        WHERE id = $1 AND batch_id = $2 AND status = 'active'
        RETURNING *`,
      [assignmentId, batchId],
    );
    return row ?? null;
  },

  // ----- groups -----
  async listGroups(batchId) {
    const { rows } = await query(
      `SELECT
         g.*,
         (SELECT COUNT(*)::int FROM group_memberships gm
            WHERE gm.group_id = g.id AND gm.left_at IS NULL) AS member_count
       FROM student_groups g
       WHERE g.batch_id = $1
       ORDER BY g.group_code`,
      [batchId],
    );
    return rows;
  },

  async createGroup(batchId, { name, group_code, description }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO student_groups (batch_id, name, group_code, description)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [batchId, name, group_code, description],
    );
    return row;
  },

  async listGroupMembers(groupId) {
    const { rows } = await query(
      `SELECT
         gm.id, gm.user_id, gm.joined_at, gm.is_leader,
         u.email,
         up.first_name, up.last_name
       FROM group_memberships gm
       JOIN users u ON u.id = gm.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE gm.group_id = $1 AND gm.left_at IS NULL
       ORDER BY gm.is_leader DESC, gm.joined_at`,
      [groupId],
    );
    return rows;
  },

  async addGroupMember(groupId, userId, isLeader = false) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO group_memberships (group_id, user_id, is_leader)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [groupId, userId, isLeader],
    );
    return row;
  },

  async removeGroupMember(groupId, membershipId) {
    const {
      rows: [row],
    } = await query(
      `UPDATE group_memberships
          SET left_at = NOW()
        WHERE id = $1 AND group_id = $2 AND left_at IS NULL
        RETURNING *`,
      [membershipId, groupId],
    );
    return row ?? null;
  },
};
