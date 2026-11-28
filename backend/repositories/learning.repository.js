import { query, withTransaction } from "../config/db.js";

export const learningRepository = {
  // ============ STUDENT-SIDE ============

  async listMyBatches(userId) {
    const { rows } = await query(
      `SELECT
         b.*,
         p.name AS program_name,
         p.code AS program_code,
         cv.title AS curriculum_title,
         cv.version_number AS curriculum_version_number,
         be.enrolled_at,
         be.status AS enrollment_status
       FROM batch_enrollments be
       JOIN batches b ON b.id = be.batch_id
       JOIN programs p ON p.id = b.program_id
       JOIN curriculum_versions cv ON cv.id = b.curriculum_version_id
       WHERE be.user_id = $1 AND be.status = 'active'
       ORDER BY be.enrolled_at DESC`,
      [userId],
    );
    return rows;
  },

  async findActiveEnrollment(userId, batchId) {
    const {
      rows: [row],
    } = await query(
      `SELECT * FROM batch_enrollments
        WHERE user_id = $1 AND batch_id = $2 AND status = 'active'`,
      [userId, batchId],
    );
    return row ?? null;
  },

  async getCurriculumTreeForBatch(batchId) {
    const {
      rows: [version],
    } = await query(
      `SELECT 
         cv.*, 
         b.name AS batch_name,
         b.batch_year,
         p.name AS program_name
       FROM batches b
       JOIN curriculum_versions cv ON cv.id = b.curriculum_version_id
       JOIN programs p ON p.id = b.program_id
       WHERE b.id = $1`,
      [batchId],
    );
    if (!version) return null;

    const { rows: phases } = await query(
      "SELECT * FROM curriculum_phases WHERE curriculum_version_id = $1 ORDER BY sequence_number",
      [version.id],
    );

    const phaseIds = phases.map((p) => p.id);
    const weeks = phaseIds.length
      ? (
          await query(
            "SELECT * FROM curriculum_weeks WHERE phase_id = ANY($1) ORDER BY sequence_number",
            [phaseIds],
          )
        ).rows
      : [];

    const weekIds = weeks.map((w) => w.id);
    const sessions = weekIds.length
      ? (
          await query(
            "SELECT * FROM curriculum_sessions WHERE week_id = ANY($1) ORDER BY sequence_number",
            [weekIds],
          )
        ).rows
      : [];

    const sessionIds = sessions.map((s) => s.id);
    const lessons = sessionIds.length
      ? (
          await query(
            "SELECT id, session_id, title, description, sequence_number, estimated_minutes, is_required FROM curriculum_lessons WHERE session_id = ANY($1) ORDER BY sequence_number",
            [sessionIds],
          )
        ).rows
      : [];

    const lessonsBySession = groupBy(lessons, "session_id");
    const sessionsByWeek = groupBy(sessions, "week_id");
    const weeksByPhase = groupBy(weeks, "phase_id");

    const treePhases = phases.map((p) => ({
      ...p,
      weeks: (weeksByPhase.get(p.id) ?? []).map((w) => ({
        ...w,
        sessions: (sessionsByWeek.get(w.id) ?? []).map((s) => ({
          ...s,
          lessons: lessonsBySession.get(s.id) ?? [],
        })),
      })),
    }));

    return { ...version, phases: treePhases };
  },

  async getProgressForBatch(batchId, userId) {
    const { rows } = await query(
      `SELECT lesson_id, status, progress_percent, started_at, completed_at, last_accessed_at
         FROM lesson_progress
        WHERE batch_id = $1 AND user_id = $2`,
      [batchId, userId],
    );
    const map = new Map();
    for (const row of rows) map.set(row.lesson_id, row);
    return map;
  },

  async getPhaseCompletionForBatch(batchId, userId) {
    const { rows } = await query(
      `SELECT phase_id, status, completion_percent, unlocked_at, completed_at
         FROM phase_completion
        WHERE batch_id = $1 AND user_id = $2`,
      [batchId, userId],
    );
    const map = new Map();
    for (const row of rows) map.set(row.phase_id, row);
    return map;
  },

  async getLessonWithAccess(userId, batchId, lessonId) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         l.*,
         s.id AS session_id, s.title AS session_title,
         w.id AS week_id, w.title AS week_title,
         ph.id AS phase_id, ph.title AS phase_title, ph.sequence_number AS phase_sequence_number,
         cv.id AS version_id, cv.title AS version_title,
         b.id AS batch_id, b.name AS batch_name
       FROM curriculum_lessons l
       JOIN curriculum_sessions s ON s.id = l.session_id
       JOIN curriculum_weeks w ON w.id = s.week_id
       JOIN curriculum_phases ph ON ph.id = w.phase_id
       JOIN curriculum_versions cv ON cv.id = ph.curriculum_version_id
       JOIN batches b ON b.curriculum_version_id = cv.id
       WHERE l.id = $1 AND b.id = $2
         AND EXISTS (
           SELECT 1 FROM batch_enrollments
            WHERE batch_id = b.id AND user_id = $3 AND status = 'active'
         )`,
      [lessonId, batchId, userId],
    );
    return row ?? null;
  },

  async getResourcesForLesson(lessonId) {
    const { rows } = await query(
      `SELECT
         r.*,
         lr.sequence_number, lr.is_required
       FROM lesson_resources lr
       JOIN learning_resources r ON r.id = lr.resource_id
       WHERE lr.lesson_id = $1 AND r.status = 'published'
       ORDER BY lr.sequence_number`,
      [lessonId],
    );
    return rows;
  },

  async getLessonProgress(batchId, userId, lessonId) {
    const {
      rows: [row],
    } = await query(
      `SELECT * FROM lesson_progress
        WHERE batch_id = $1 AND user_id = $2 AND lesson_id = $3`,
      [batchId, userId, lessonId],
    );
    return row ?? null;
  },

  async upsertLessonProgress({ batchId, userId, lessonId, status }) {
    const completedAt = status === "completed" ? new Date() : null;
    const percent =
      status === "completed" ? 100 : status === "in_progress" ? 50 : 0;
    const startedAt = status !== "not_started" ? new Date() : null;

    const {
      rows: [row],
    } = await query(
      `INSERT INTO lesson_progress
         (batch_id, user_id, lesson_id, status, progress_percent, started_at, last_accessed_at, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), $7)
       ON CONFLICT (batch_id, user_id, lesson_id) DO UPDATE
         SET status = EXCLUDED.status,
             progress_percent = EXCLUDED.progress_percent,
             started_at = COALESCE(lesson_progress.started_at, EXCLUDED.started_at),
             last_accessed_at = NOW(),
             completed_at = CASE
               WHEN EXCLUDED.status = 'completed' THEN COALESCE(lesson_progress.completed_at, NOW())
               ELSE lesson_progress.completed_at
             END,
             updated_at = NOW()
       RETURNING *`,
      [batchId, userId, lessonId, status, percent, startedAt, completedAt],
    );
    return row;
  },

  async logActivity({
    batchId,
    userId,
    action,
    entityType,
    entityId,
    metadata,
  }) {
    await query(
      `INSERT INTO learning_activity (batch_id, user_id, action, entity_type, entity_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        batchId,
        userId,
        action,
        entityType,
        entityId,
        JSON.stringify(metadata ?? {}),
      ],
    );
  },

  async computeAndUpdatePhaseCompletion(batchId, userId, phaseId) {
    // Count all lessons in phase + how many are completed by user
    const {
      rows: [counts],
    } = await query(
      `SELECT
         COUNT(l.id)::int AS total,
         COUNT(lp.id) FILTER (WHERE lp.status = 'completed')::int AS completed
       FROM curriculum_lessons l
       JOIN curriculum_sessions s ON s.id = l.session_id
       JOIN curriculum_weeks w ON w.id = s.week_id
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id
        AND lp.batch_id = $1
        AND lp.user_id = $2
       WHERE w.phase_id = $3 AND l.is_required = TRUE`,
      [batchId, userId, phaseId],
    );

    const total = counts.total;
    const completed = counts.completed;
    const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
    const isComplete = total > 0 && completed === total;

    const {
      rows: [row],
    } = await query(
      `INSERT INTO phase_completion (batch_id, user_id, phase_id, status, completion_percent, completed_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (batch_id, user_id, phase_id) DO UPDATE
         SET status = CASE
               WHEN EXCLUDED.status = 'completed' THEN 'completed'
               ELSE phase_completion.status
             END,
             completion_percent = EXCLUDED.completion_percent,
             completed_at = CASE
               WHEN EXCLUDED.status = 'completed' THEN COALESCE(phase_completion.completed_at, NOW())
               ELSE phase_completion.completed_at
             END,
             updated_at = NOW()
       RETURNING *`,
      [
        batchId,
        userId,
        phaseId,
        isComplete ? "completed" : "in_progress",
        percent,
        isComplete ? new Date() : null,
      ],
    );
    return row;
  },

  async getBatchOverview(batchId, userId) {
    const {
      rows: [summary],
    } = await query(
      `SELECT
         (SELECT COUNT(*)::int FROM curriculum_lessons l
            JOIN curriculum_sessions s ON s.id = l.session_id
            JOIN curriculum_weeks w ON w.id = s.week_id
            JOIN curriculum_phases ph ON ph.id = w.phase_id
            JOIN curriculum_versions cv ON cv.id = ph.curriculum_version_id
            JOIN batches b ON b.curriculum_version_id = cv.id
           WHERE b.id = $1 AND l.is_required = TRUE) AS total_required_lessons,
         (SELECT COUNT(*)::int FROM lesson_progress
           WHERE batch_id = $1 AND user_id = $2 AND status = 'completed') AS completed_lessons,
         (SELECT COUNT(*)::int FROM phase_completion
           WHERE batch_id = $1 AND user_id = $2 AND status = 'completed') AS completed_phases`,
      [batchId, userId],
    );
    return summary;
  },
  async listBatchStudentIds(batchId) {
    const { rows } = await query(
      `SELECT user_id FROM batch_enrollments
        WHERE batch_id = $1 AND status = 'active'`,
      [batchId],
    );
    return rows.map((r) => r.user_id);
  },
};

function groupBy(rows, key) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], []);
    map.get(row[key]).push(row);
  }
  return map;
}
