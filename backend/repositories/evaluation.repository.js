import { query } from "../config/db.js";

export const evaluationRepository = {
  async getBatchWeeks(batchId) {
    const { rows } = await query(
      `SELECT w.id, w.title, w.sequence_number, p.title AS phase_title
         FROM curriculum_weeks w
         JOIN curriculum_phases p ON p.id = w.phase_id
         JOIN curriculum_versions v ON v.id = p.curriculum_version_id
         JOIN batches b ON b.curriculum_version_id = v.id
        WHERE b.id = $1
        ORDER BY p.sequence_number, w.sequence_number`,
      [batchId],
    );
    return rows;
  },

  async getBatchGroups(batchId) {
    const { rows } = await query(
      `SELECT id, name, group_code FROM student_groups WHERE batch_id = $1`,
      [batchId],
    );
    return rows;
  },

  async getEvaluationData(batchId, weekId) {
    // 1. Get all students (Use LEFT JOIN for profiles, but INNER JOIN for enrollments)
    const { rows: students } = await query(
      `SELECT 
         be.user_id, 
         COALESCE(u.email, 'No email') AS email, 
         COALESCE(up.first_name, 'Unknown') AS first_name, 
         COALESCE(up.last_name, 'Student') AS last_name, 
         gm.group_id
       FROM batch_enrollments be
       JOIN users u ON u.id = be.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN group_memberships gm ON gm.user_id = be.user_id AND gm.left_at IS NULL
       WHERE be.batch_id = $1 AND be.status = 'active'`,
      [batchId],
    );

    // 2. Get all lessons for this week
    const { rows: lessons } = await query(
      `SELECT l.id FROM curriculum_lessons l
         JOIN curriculum_sessions s ON s.id = l.session_id
        WHERE s.week_id = $1`,
      [weekId],
    );
    const lessonIds = lessons.map((l) => l.id);

    // 3. Get lesson progress (Step 1)
    const { rows: progress } = lessonIds.length
      ? await query(
          `SELECT user_id, COUNT(*) FILTER (WHERE status = 'completed') AS completed
         FROM lesson_progress
        WHERE batch_id = $1 AND lesson_id = ANY($2)
        GROUP BY user_id`,
          [batchId, lessonIds],
        )
      : { rows: [] };

    // 4. Get attendance (Step 2)
    const { rows: sessions } = await query(
      `SELECT id FROM live_sessions WHERE batch_id = $1 AND curriculum_session_id IN (
         SELECT id FROM curriculum_sessions WHERE week_id = $2
       )`,
      [batchId, weekId],
    );
    const sessionIds = sessions.map((s) => s.id);

    const { rows: attendance } = sessionIds.length
      ? await query(
          `SELECT user_id, COUNT(*) FILTER (WHERE attendance_status IN ('present', 'late')) AS attended
         FROM live_session_attendance
        WHERE live_session_id = ANY($1)
        GROUP BY user_id`,
          [sessionIds],
        )
      : { rows: [] };

    // 5. Get checklist completions (Step 3) - Counting actual completed items
    const { rows: checklistItems } = await query(
      `SELECT ci.id 
         FROM checklist_items ci
         JOIN checklists c ON c.id = ci.checklist_id
         JOIN curriculum_lessons l ON l.id = c.lesson_id
         JOIN curriculum_sessions s ON s.id = l.session_id
        WHERE s.week_id = $1`,
      [weekId],
    );
    const checklistItemIds = checklistItems.map((c) => c.id);

    const { rows: checklistCompletions } = checklistItemIds.length
      ? await query(
          `SELECT user_id, COUNT(*) FILTER (WHERE is_completed = TRUE) AS completed
         FROM checklist_completions
        WHERE checklist_item_id = ANY($1) AND batch_id = $2
        GROUP BY user_id`,
          [checklistItemIds, batchId],
        )
      : { rows: [] };

    return {
      students,
      stats: {
        totalLessons: lessonIds.length,
        totalSessions: sessionIds.length,
        totalChecklistItems: checklistItemIds.length,
      },
      progress: Object.fromEntries(
        progress.map((p) => [p.user_id, p.completed]),
      ),
      attendance: Object.fromEntries(
        attendance.map((a) => [a.user_id, a.attended]),
      ),
      checklist: Object.fromEntries(
        checklistCompletions.map((c) => [c.user_id, c.completed]),
      ),
    };
  },
};
