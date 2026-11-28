import { query, withTransaction } from "../config/db.js";

export const assessmentRepository = {
  // ============ AUTHORING ============
  async create({
    curriculum_phase_id,
    title,
    description,
    instructions,
    assessment_type,
    total_marks,
    pass_mark,
    duration_minutes,
    max_attempts,
    created_by,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO assessments
         (curriculum_phase_id, title, description, instructions,
          assessment_type, total_marks, pass_mark, duration_minutes,
          max_attempts, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        curriculum_phase_id,
        title,
        description,
        instructions,
        assessment_type,
        total_marks,
        pass_mark,
        duration_minutes,
        max_attempts,
        created_by,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [assessment],
    } = await query("SELECT * FROM assessments WHERE id = $1", [id]);
    if (!assessment) return null;

    const { rows: questions } = await query(
      "SELECT * FROM assessment_questions WHERE assessment_id = $1 ORDER BY sequence_number",
      [id],
    );

    const questionIds = questions.map((q) => q.id);
    const options = questionIds.length
      ? (
          await query(
            "SELECT * FROM assessment_options WHERE question_id = ANY($1) ORDER BY question_id, sequence_number",
            [questionIds],
          )
        ).rows
      : [];

    const optionsByQuestion = new Map();
    for (const o of options) {
      if (!optionsByQuestion.has(o.question_id))
        optionsByQuestion.set(o.question_id, []);
      optionsByQuestion.get(o.question_id).push(o);
    }

    return {
      ...assessment,
      questions: questions.map((q) => ({
        ...q,
        options: optionsByQuestion.get(q.id) ?? [],
      })),
    };
  },

  async listByPhase(phaseId) {
    const { rows } = await query(
      `SELECT
         a.*,
         (SELECT COUNT(*)::int FROM assessment_questions q
            WHERE q.assessment_id = a.id) AS question_count,
         (SELECT COUNT(*)::int FROM assessment_attempts at
            WHERE at.assessment_id = a.id) AS attempt_count
       FROM assessments a
       WHERE a.curriculum_phase_id = $1
       ORDER BY a.created_at DESC`,
      [phaseId],
    );
    return rows;
  },

  async update(
    id,
    {
      title,
      description,
      instructions,
      duration_minutes,
      max_attempts,
      total_marks,
      pass_mark,
    },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessments
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              instructions = COALESCE($4, instructions),
              duration_minutes = COALESCE($5, duration_minutes),
              max_attempts = COALESCE($6, max_attempts),
              total_marks = COALESCE($7, total_marks),
              pass_mark = COALESCE($8, pass_mark),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        title,
        description,
        instructions,
        duration_minutes,
        max_attempts,
        total_marks,
        pass_mark,
      ],
    );
    return row ?? null;
  },

  async publish(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessments
          SET status = 'published', published_at = COALESCE(published_at, NOW()), updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async close(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessments SET status = 'closed', updated_at = NOW()
        WHERE id = $1 RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM assessments WHERE id = $1", [id]);
  },

  // ============ QUESTIONS ============
  async addQuestion(
    assessmentId,
    {
      question_text,
      question_type,
      marks,
      sequence_number,
      explanation,
      settings,
      options,
    },
  ) {
    return withTransaction(async (client) => {
      const {
        rows: [q],
      } = await client.query(
        `INSERT INTO assessment_questions
           (assessment_id, question_text, question_type, marks, sequence_number, explanation, settings)
         VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::jsonb, '{}'::jsonb))
         RETURNING *`,
        [
          assessmentId,
          question_text,
          question_type,
          marks,
          sequence_number,
          explanation,
          settings ? JSON.stringify(settings) : null,
        ],
      );

      if (options?.length) {
        let seq = 1;
        for (const opt of options) {
          await client.query(
            `INSERT INTO assessment_options
               (question_id, option_text, sequence_number, is_correct)
             VALUES ($1, $2, $3, $4)`,
            [q.id, opt.option_text, seq, opt.is_correct ?? false],
          );
          seq++;
        }
      }

      return q;
    });
  },

  async findQuestionById(id) {
    const {
      rows: [q],
    } = await query("SELECT * FROM assessment_questions WHERE id = $1", [id]);
    if (!q) return null;
    const { rows: options } = await query(
      "SELECT * FROM assessment_options WHERE question_id = $1 ORDER BY sequence_number",
      [id],
    );
    return { ...q, options };
  },

  async updateQuestion(id, { question_text, marks, explanation }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessment_questions
          SET question_text = COALESCE($2, question_text),
              marks = COALESCE($3, marks),
              explanation = COALESCE($4, explanation)
        WHERE id = $1
        RETURNING *`,
      [id, question_text, marks, explanation],
    );
    return row ?? null;
  },

  async replaceQuestionOptions(questionId, options) {
    return withTransaction(async (client) => {
      await client.query(
        "DELETE FROM assessment_options WHERE question_id = $1",
        [questionId],
      );
      let seq = 1;
      for (const opt of options) {
        await client.query(
          `INSERT INTO assessment_options (question_id, option_text, sequence_number, is_correct)
           VALUES ($1, $2, $3, $4)`,
          [questionId, opt.option_text, seq, opt.is_correct ?? false],
        );
        seq++;
      }
    });
  },

  async deleteQuestion(id) {
    await query("DELETE FROM assessment_questions WHERE id = $1", [id]);
  },

  // ============ ASSIGNMENTS ============
  async assignToBatch(
    assessmentId,
    { batch_id, available_from, due_at, assigned_by },
  ) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO assessment_assignments
         (assessment_id, batch_id, available_from, due_at, assigned_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (assessment_id, batch_id) DO UPDATE
         SET available_from = EXCLUDED.available_from,
             due_at = EXCLUDED.due_at
       RETURNING *`,
      [assessmentId, batch_id, available_from, due_at, assigned_by],
    );
    return row;
  },

  async listAssignments(assessmentId) {
    const { rows } = await query(
      `SELECT aa.*, b.name AS batch_name, b.batch_code
         FROM assessment_assignments aa
         JOIN batches b ON b.id = aa.batch_id
        WHERE aa.assessment_id = $1
        ORDER BY aa.assigned_at DESC`,
      [assessmentId],
    );
    return rows;
  },

  async findAssignmentForBatch(assessmentId, batchId) {
    const {
      rows: [row],
    } = await query(
      `SELECT * FROM assessment_assignments
        WHERE assessment_id = $1 AND batch_id = $2`,
      [assessmentId, batchId],
    );
    return row ?? null;
  },

  // ============ ATTEMPTS (student) ============
  async listAttemptsForUser(assessmentId, userId) {
    const { rows } = await query(
      `SELECT * FROM assessment_attempts
        WHERE assessment_id = $1 AND user_id = $2
        ORDER BY attempt_number DESC`,
      [assessmentId, userId],
    );
    return rows;
  },

  async countAttempts(assessmentId, userId) {
    const {
      rows: [row],
    } = await query(
      `SELECT COUNT(*)::int AS n FROM assessment_attempts
        WHERE assessment_id = $1 AND user_id = $2 AND status IN ('submitted','graded')`,
      [assessmentId, userId],
    );
    return row.n;
  },

  async createAttempt(assessmentId, batchId, userId) {
    const {
      rows: [countRow],
    } = await query(
      `SELECT COALESCE(MAX(attempt_number), 0) + 1 AS next
         FROM assessment_attempts WHERE assessment_id = $1 AND user_id = $2`,
      [assessmentId, userId],
    );
    const {
      rows: [row],
    } = await query(
      `INSERT INTO assessment_attempts
         (assessment_id, batch_id, user_id, attempt_number)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [assessmentId, batchId, userId, countRow.next],
    );
    return row;
  },

  async findAttemptById(id) {
    const {
      rows: [row],
    } = await query("SELECT * FROM assessment_attempts WHERE id = $1", [id]);
    return row ?? null;
  },

  async findAttemptByUserAndId(id, userId) {
    const {
      rows: [row],
    } = await query(
      "SELECT * FROM assessment_attempts WHERE id = $1 AND user_id = $2",
      [id, userId],
    );
    return row ?? null;
  },

  async upsertAnswer(
    attemptId,
    questionId,
    { selected_option_ids, answer_text },
  ) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO assessment_answers (attempt_id, question_id, selected_option_ids, answer_text)
       VALUES ($1, $2, $3::uuid[], $4)
       ON CONFLICT (attempt_id, question_id) DO UPDATE
         SET selected_option_ids = EXCLUDED.selected_option_ids,
             answer_text = EXCLUDED.answer_text
       RETURNING *`,
      [attemptId, questionId, selected_option_ids ?? [], answer_text ?? null],
    );
    return row;
  },

  async listAnswers(attemptId) {
    const { rows } = await query(
      `SELECT
         a.*,
         q.question_text, q.question_type, q.marks, q.sequence_number,
         q.explanation
       FROM assessment_answers a
       JOIN assessment_questions q ON q.id = a.question_id
       WHERE a.attempt_id = $1
       ORDER BY q.sequence_number`,
      [attemptId],
    );
    return rows;
  },

  async gradeAnswer(answerId, { awarded_marks, feedback, graded_by }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessment_answers
          SET awarded_marks = $2,
              feedback = $3,
              graded_by = $4,
              graded_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [answerId, awarded_marks, feedback, graded_by],
    );
    return row ?? null;
  },

  async markAttemptGraded(attemptId, { score, passed, status = "graded" }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessment_attempts
          SET score = $2,
              passed = $3,
              status = $4::varchar,
              graded_at = NOW(),
              submitted_at = COALESCE(submitted_at, NOW())
        WHERE id = $1
        RETURNING *`,
      [attemptId, score, passed, status],
    );
    return row ?? null;
  },

  async submitAttempt(attemptId) {
    const {
      rows: [row],
    } = await query(
      `UPDATE assessment_attempts
          SET status = 'submitted',
              submitted_at = NOW()
        WHERE id = $1 AND status = 'in_progress'
        RETURNING *`,
      [attemptId],
    );
    return row ?? null;
  },
  async listAll({ status } = {}) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (status) {
      conditions.push(`a.status = $${i}`);
      values.push(status);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         a.id, a.title, a.assessment_type, a.total_marks, a.pass_mark, a.status,
         a.created_at,
         p.title AS phase_title, p.sequence_number AS phase_number,
         prog.name AS program_name,
         (SELECT COUNT(*)::int FROM assessment_attempts at
            WHERE at.assessment_id = a.id) AS attempt_count
       FROM assessments a
       JOIN curriculum_phases p ON p.id = a.curriculum_phase_id
       JOIN curriculum_versions cv ON cv.id = p.curriculum_version_id
       JOIN programs prog ON prog.id = cv.program_id
       ${where}
       ORDER BY a.created_at DESC`,
      values,
    );
    return rows;
  },
  // ============ INSTRUCTOR VIEW ============
  async listAttemptsForAssessment(assessmentId) {
    const { rows } = await query(
      `SELECT
         at.*,
         u.email,
         up.first_name, up.last_name
       FROM assessment_attempts at
       JOIN users u ON u.id = at.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE at.assessment_id = $1
       ORDER BY at.started_at DESC`,
      [assessmentId],
    );
    return rows;
  },
};
