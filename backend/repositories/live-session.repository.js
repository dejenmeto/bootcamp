import { query } from "../config/db.js";

export const liveSessionRepository = {
  async listByBatch(batchId, { from, to, status, limit = 100 } = {}) {
    const conditions = ["ls.batch_id = $1"];
    const values = [batchId];
    let i = 2;

    if (from) {
      conditions.push(`ls.starts_at >= $${i}`);
      values.push(from);
      i++;
    }
    if (to) {
      conditions.push(`ls.starts_at <= $${i}`);
      values.push(to);
      i++;
    }
    if (status) {
      conditions.push(`ls.status = $${i}`);
      values.push(status);
      i++;
    }

    const { rows } = await query(
      `SELECT
         ls.*,
         cs.title AS curriculum_session_title,
         (SELECT COUNT(*)::int FROM live_session_attendance a
            WHERE a.live_session_id = ls.id AND a.attendance_status = 'present') AS present_count,
         (SELECT COUNT(*)::int FROM live_session_attendance a
            WHERE a.live_session_id = ls.id) AS total_marked
       FROM live_sessions ls
       LEFT JOIN curriculum_sessions cs ON cs.id = ls.curriculum_session_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY ls.starts_at ASC
       LIMIT $${i}`,
      [...values, limit],
    );
    return rows;
  },

  async listForUser(userId, { from, to, status, limit = 100 } = {}) {
    const conditions = [
      // Check if user is an enrolled student OR an assigned staff member
      `(
        EXISTS (
          SELECT 1 FROM batch_enrollments be
           WHERE be.batch_id = ls.batch_id AND be.user_id = $1 AND be.status = 'active'
        )
        OR
        EXISTS (
          SELECT 1 FROM batch_staff_assignments bsa
           WHERE bsa.batch_id = ls.batch_id AND bsa.user_id = $1 AND bsa.status = 'active'
        )
      )`,
    ];
    const values = [userId];
    let i = 2;

    if (from) {
      conditions.push(`ls.starts_at >= $${i}`);
      values.push(from);
      i++;
    }
    if (to) {
      conditions.push(`ls.starts_at <= $${i}`);
      values.push(to);
      i++;
    }
    if (status) {
      conditions.push(`ls.status = $${i}`);
      values.push(status);
      i++;
    }

    const { rows } = await query(
      `SELECT
         ls.*,
         b.name AS batch_name, b.batch_code,
         p.name AS program_name,
         cs.title AS curriculum_session_title,
         (SELECT a.attendance_status FROM live_session_attendance a
            WHERE a.live_session_id = ls.id AND a.user_id = $1) AS my_attendance
       FROM live_sessions ls
       JOIN batches b ON b.id = ls.batch_id
       JOIN programs p ON p.id = b.program_id
       LEFT JOIN curriculum_sessions cs ON cs.id = ls.curriculum_session_id
       WHERE ${conditions.join(" AND ")}
       ORDER BY ls.starts_at ASC
       LIMIT $${i}`,
      [...values, limit],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         ls.*,
         b.name AS batch_name, b.batch_code,
         p.name AS program_name,
         cs.title AS curriculum_session_title
       FROM live_sessions ls
       JOIN batches b ON b.id = ls.batch_id
       JOIN programs p ON p.id = b.program_id
       LEFT JOIN curriculum_sessions cs ON cs.id = ls.curriculum_session_id
       WHERE ls.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async create({
    batch_id,
    curriculum_session_id,
    title,
    description,
    meeting_provider,
    meeting_url,
    starts_at,
    ends_at,
    created_by,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO live_sessions
         (batch_id, curriculum_session_id, title, description,
          meeting_provider, meeting_url, starts_at, ends_at, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        batch_id,
        curriculum_session_id,
        title,
        description,
        meeting_provider,
        meeting_url,
        starts_at,
        ends_at,
        created_by,
      ],
    );
    return row;
  },

  async update(
    id,
    {
      title,
      description,
      meeting_provider,
      meeting_url,
      recording_url,
      starts_at,
      ends_at,
      status,
    },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE live_sessions
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              meeting_provider = COALESCE($4, meeting_provider),
              meeting_url = COALESCE($5, meeting_url),
              recording_url = COALESCE($6, recording_url),
              starts_at = COALESCE($7, starts_at),
              ends_at = COALESCE($8, ends_at),
              status = COALESCE($9::varchar, status),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        title,
        description,
        meeting_provider,
        meeting_url,
        recording_url,
        starts_at,
        ends_at,
        status,
      ],
    );
    return row ?? null;
  },

  async cancel(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE live_sessions
          SET status = 'cancelled', updated_at = NOW()
        WHERE id = $1 AND status IN ('scheduled', 'live')
        RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM live_sessions WHERE id = $1", [id]);
  },

  // ============ ATTENDANCE ============
  async listAttendance(sessionId) {
    const { rows } = await query(
      `SELECT
         a.*,
         u.email,
         up.first_name, up.last_name
       FROM live_session_attendance a
       JOIN users u ON u.id = a.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE a.live_session_id = $1
       ORDER BY up.first_name, up.last_name`,
      [sessionId],
    );
    return rows;
  },

  async listBatchStudents(batchId) {
    const { rows } = await query(
      `SELECT
         be.user_id,
         u.email,
         up.first_name, up.last_name
       FROM batch_enrollments be
       JOIN users u ON u.id = be.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE be.batch_id = $1 AND be.status = 'active'
       ORDER BY up.first_name, up.last_name`,
      [batchId],
    );
    return rows;
  },

  async upsertAttendance({
    sessionId,
    userId,
    attendanceStatus,
    remarks,
    recordedBy,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO live_session_attendance
         (live_session_id, user_id, attendance_status, remarks, recorded_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (live_session_id, user_id) DO UPDATE
         SET attendance_status = EXCLUDED.attendance_status,
             remarks = EXCLUDED.remarks,
             recorded_by = EXCLUDED.recorded_by,
             recorded_at = NOW()
       RETURNING *`,
      [sessionId, userId, attendanceStatus, remarks, recordedBy],
    );
    return row;
  },

  async bulkUpsertAttendance(sessionId, entries, recordedBy) {
    // Simple loop — safe for class sizes < 200
    for (const entry of entries) {
      await this.upsertAttendance({
        sessionId,
        userId: entry.user_id,
        attendanceStatus: entry.attendance_status,
        remarks: entry.remarks,
        recordedBy,
      });
    }
    return this.listAttendance(sessionId);
  },
};
