import { query } from "../config/db.js";

export const progressionRepository = {
  /**
   * List all phases in a batch's curriculum, ordered by sequence_number,
   * with their completion rules for reference.
   */
  async listPhasesForBatch(batchId) {
    const { rows } = await query(
      `SELECT p.*
         FROM curriculum_phases p
         JOIN curriculum_versions v ON v.id = p.curriculum_version_id
         JOIN batches b ON b.curriculum_version_id = v.id
        WHERE b.id = $1
        ORDER BY p.sequence_number`,
      [batchId],
    );
    return rows;
  },

  /**
   * Get existing phase_completion records for a student in a batch.
   * Returns a map keyed by phase_id.
   */
  async getCompletionMap(batchId, userId) {
    const { rows } = await query(
      `SELECT * FROM phase_completion
        WHERE batch_id = $1 AND user_id = $2`,
      [batchId, userId],
    );
    const map = new Map();
    for (const row of rows) map.set(row.phase_id, row);
    return map;
  },

  /**
   * Count required lessons + completed ones for a phase.
   */
  async getPhaseLessonStats(batchId, userId, phaseId) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         COUNT(l.id) FILTER (WHERE l.is_required = TRUE)::int AS total_required,
         COUNT(lp.id) FILTER (WHERE lp.status = 'completed' AND l.is_required = TRUE)::int AS completed_required
       FROM curriculum_lessons l
       JOIN curriculum_sessions s ON s.id = l.session_id
       JOIN curriculum_weeks w ON w.id = s.week_id
       LEFT JOIN lesson_progress lp
         ON lp.lesson_id = l.id
        AND lp.batch_id = $1
        AND lp.user_id = $2
       WHERE w.phase_id = $3`,
      [batchId, userId, phaseId],
    );
    return {
      total_required: row?.total_required ?? 0,
      completed_required: row?.completed_required ?? 0,
    };
  },

  /**
   * List assessments attached to a phase + the student's best attempt per assessment.
   * Returns for each assessment: { assessment_id, title, pass_mark, best_score, passed }
   */
  async getPhaseAssessmentStats(batchId, userId, phaseId) {
    const { rows } = await query(
      `SELECT
         a.id AS assessment_id,
         a.title,
         a.pass_mark,
         a.status AS assessment_status,
         (SELECT MAX(at.score) FROM assessment_attempts at
            WHERE at.assessment_id = a.id
              AND at.user_id = $2
              AND at.batch_id = $1
              AND at.status = 'graded') AS best_score,
         EXISTS (
           SELECT 1 FROM assessment_attempts at
            WHERE at.assessment_id = a.id
              AND at.user_id = $2
              AND at.batch_id = $1
              AND at.status = 'graded'
              AND at.passed = TRUE
         ) AS passed
       FROM assessments a
       JOIN assessment_assignments aa ON aa.assessment_id = a.id
       WHERE a.curriculum_phase_id = $3
         AND aa.batch_id = $1
         AND a.status IN ('published','closed')`,
      [batchId, userId, phaseId],
    );
    return rows;
  },

  /**
   * Upsert phase completion record.
   */
  async upsertCompletion({
    batchId,
    userId,
    phaseId,
    status,
    completionPercent,
    unlockReason,
    completionReason,
    unlockedBy,
    completedBy,
    notes,
  }) {
    const unlockedAt = status !== "locked" && unlockReason ? new Date() : null;
    const completedAt =
      status === "completed" || status === "failed" ? new Date() : null;

    const {
      rows: [row],
    } = await query(
      `INSERT INTO phase_completion
         (batch_id, user_id, phase_id, status, completion_percent,
          unlocked_at, completed_at, unlock_reason, completion_reason,
          unlocked_by, completed_by, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       ON CONFLICT (batch_id, user_id, phase_id) DO UPDATE
         SET status = EXCLUDED.status,
             completion_percent = EXCLUDED.completion_percent,
             unlocked_at = COALESCE(phase_completion.unlocked_at, EXCLUDED.unlocked_at),
             completed_at = CASE
               WHEN EXCLUDED.status IN ('completed','failed')
                 THEN COALESCE(phase_completion.completed_at, NOW())
               ELSE phase_completion.completed_at
             END,
             unlock_reason = COALESCE(EXCLUDED.unlock_reason, phase_completion.unlock_reason),
             completion_reason = COALESCE(EXCLUDED.completion_reason, phase_completion.completion_reason),
             unlocked_by = COALESCE(EXCLUDED.unlocked_by, phase_completion.unlocked_by),
             completed_by = COALESCE(EXCLUDED.completed_by, phase_completion.completed_by),
             notes = COALESCE(EXCLUDED.notes, phase_completion.notes),
             updated_at = NOW()
       RETURNING *`,
      [
        batchId,
        userId,
        phaseId,
        status,
        completionPercent,
        unlockedAt,
        completedAt,
        unlockReason ?? null,
        completionReason ?? null,
        unlockedBy ?? null,
        completedBy ?? null,
        notes ?? null,
      ],
    );
    return row;
  },

  /**
   * Log a progression event.
   */
  async logEvent({
    batchId,
    userId,
    phaseId,
    eventType,
    reason,
    performedBy,
    metadata,
  }) {
    await query(
      `INSERT INTO phase_progression_events
         (batch_id, user_id, phase_id, event_type, reason, performed_by, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
      [
        batchId,
        userId,
        phaseId,
        eventType,
        reason,
        performedBy ?? null,
        JSON.stringify(metadata ?? {}),
      ],
    );
  },

  /**
   * List events for a student in a batch (audit trail).
   */
  async listEvents(batchId, userId) {
    const { rows } = await query(
      `SELECT e.*, p.title AS phase_title, p.sequence_number AS phase_sequence
         FROM phase_progression_events e
         JOIN curriculum_phases p ON p.id = e.phase_id
        WHERE e.batch_id = $1 AND e.user_id = $2
        ORDER BY e.created_at DESC`,
      [batchId, userId],
    );
    return rows;
  },

  /**
   * List all students in a batch with their completion per phase.
   * Used by instructor progress overview.
   */
  async getBatchProgressOverview(batchId) {
    const { rows } = await query(
      `SELECT
         be.user_id,
         u.email,
         up.first_name, up.last_name,
         pc.phase_id,
         pc.status AS phase_status,
         pc.completion_percent
       FROM batch_enrollments be
       JOIN users u ON u.id = be.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN phase_completion pc
         ON pc.batch_id = be.batch_id AND pc.user_id = be.user_id
       WHERE be.batch_id = $1 AND be.status = 'active'
       ORDER BY up.first_name, up.last_name`,
      [batchId],
    );
    return rows;
  },
};
