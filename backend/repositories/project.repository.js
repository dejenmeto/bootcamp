import { query } from "../config/db.js";

export const projectRepository = {
  // ============ AUTHORING ============
  async create({
    program_id,
    phase_id,
    title,
    description,
    instructions,
    project_type,
    max_score,
    created_by,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO projects
         (program_id, phase_id, title, description, instructions,
          project_type, max_score, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        program_id,
        phase_id,
        title,
        description,
        instructions,
        project_type,
        max_score,
        created_by,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [project],
    } = await query("SELECT * FROM projects WHERE id = $1", [id]);
    if (!project) return null;

    const { rows: milestones } = await query(
      "SELECT * FROM project_milestones WHERE project_id = $1 ORDER BY sequence_number",
      [id],
    );
    const { rows: resources } = await query(
      `SELECT r.*, f.original_name, f.mime_type
         FROM project_resources r
         LEFT JOIN stored_files f ON f.id = r.file_id
        WHERE r.project_id = $1`,
      [id],
    );
    const { rows: assignments } = await query(
      `SELECT aa.*, b.name AS batch_name, b.batch_code
         FROM project_batch_assignments aa
         JOIN batches b ON b.id = aa.batch_id
        WHERE aa.project_id = $1`,
      [id],
    );
    return {
      ...project,
      milestones,
      resources,
      assignments,
    };
  },

  async listByProgram(programId) {
    const { rows } = await query(
      `SELECT
         p.*,
         (SELECT COUNT(*)::int FROM project_submissions s
            WHERE s.project_id = p.id) AS submission_count,
         (SELECT COUNT(*)::int FROM project_batch_assignments aa
            WHERE aa.project_id = p.id) AS batch_count
       FROM projects p
       WHERE p.program_id = $1
       ORDER BY p.created_at DESC`,
      [programId],
    );
    return rows;
  },

  async update(
    id,
    { title, description, instructions, project_type, max_score },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE projects
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              instructions = COALESCE($4, instructions),
              project_type = COALESCE($5::varchar, project_type),
              max_score = COALESCE($6, max_score),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, title, description, instructions, project_type, max_score],
    );
    return row ?? null;
  },

  async publish(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE projects SET status = 'published', updated_at = NOW()
        WHERE id = $1 RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async close(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE projects SET status = 'closed', updated_at = NOW()
        WHERE id = $1 RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM projects WHERE id = $1", [id]);
  },

  // ============ MILESTONES ============
  async addMilestone(
    projectId,
    { title, description, sequence_number, due_at, is_required },
  ) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO project_milestones
         (project_id, title, description, sequence_number, due_at, is_required)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6, TRUE))
       RETURNING *`,
      [projectId, title, description, sequence_number, due_at, is_required],
    );
    return row;
  },

  async deleteMilestone(id) {
    await query("DELETE FROM project_milestones WHERE id = $1", [id]);
  },

  // ============ ASSIGN TO BATCH ============
  async assignToBatch(projectId, { batch_id, due_at, assigned_by }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO project_batch_assignments (project_id, batch_id, due_at, assigned_by)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (project_id, batch_id) DO UPDATE
         SET due_at = EXCLUDED.due_at
       RETURNING *`,
      [projectId, batch_id, due_at, assigned_by],
    );
    return row;
  },

  async findAssignment(projectId, batchId) {
    const {
      rows: [row],
    } = await query(
      "SELECT * FROM project_batch_assignments WHERE project_id = $1 AND batch_id = $2",
      [projectId, batchId],
    );
    return row ?? null;
  },

  // ============ STUDENT SUBMISSIONS ============
  async listMySubmissions(projectId, userId) {
    const { rows } = await query(
      `SELECT s.*,
         (SELECT json_agg(f.id) FROM project_submission_files f
            WHERE f.submission_id = s.id) AS file_ids
         FROM project_submissions s
        WHERE s.project_id = $1 AND s.user_id = $2
        ORDER BY s.submission_number DESC`,
      [projectId, userId],
    );
    return rows;
  },

  async createSubmission({
    project_id,
    batch_id,
    user_id,
    repository_url,
    deployment_url,
    description,
    technologies,
  }) {
    const {
      rows: [countRow],
    } = await query(
      `SELECT COALESCE(MAX(submission_number), 0) + 1 AS next
         FROM project_submissions WHERE project_id = $1 AND user_id = $2`,
      [project_id, user_id],
    );
    const {
      rows: [row],
    } = await query(
      `INSERT INTO project_submissions
         (project_id, batch_id, user_id, submission_number,
          repository_url, deployment_url, description, technologies,
          status, submitted_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'submitted', NOW())
       RETURNING *`,
      [
        project_id,
        batch_id,
        user_id,
        countRow.next,
        repository_url,
        deployment_url,
        description,
        technologies,
      ],
    );
    return row;
  },

  async addSubmissionFile(submissionId, fileId, description) {
    await query(
      `INSERT INTO project_submission_files (submission_id, file_id, description)
       VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`,
      [submissionId, fileId, description],
    );
  },

  async findSubmissionById(id) {
    const {
      rows: [submission],
    } = await query(
      `SELECT s.*, u.email AS student_email,
              up.first_name, up.last_name,
              p.title AS project_title, p.max_score
         FROM project_submissions s
         JOIN users u ON u.id = s.user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
         JOIN projects p ON p.id = s.project_id
        WHERE s.id = $1`,
      [id],
    );
    if (!submission) return null;

    const { rows: files } = await query(
      `SELECT f.*, sf.description
         FROM project_submission_files sf
         JOIN stored_files f ON f.id = sf.file_id
        WHERE sf.submission_id = $1`,
      [id],
    );

    const { rows: reviews } = await query(
      `SELECT r.*, u.email AS reviewer_email, up.first_name, up.last_name
         FROM project_reviews r
         JOIN users u ON u.id = r.reviewer_user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE r.submission_id = $1
        ORDER BY r.reviewed_at DESC`,
      [id],
    );

    return { ...submission, files, reviews };
  },

  async setSubmissionStatus(id, status) {
    const {
      rows: [row],
    } = await query(
      `UPDATE project_submissions SET status = $2::varchar WHERE id = $1 RETURNING *`,
      [id, status],
    );
    return row ?? null;
  },

  async listSubmissions(projectId) {
    const { rows } = await query(
      `SELECT s.*, u.email AS student_email,
              up.first_name, up.last_name
         FROM project_submissions s
         JOIN users u ON u.id = s.user_id
         LEFT JOIN user_profiles up ON up.user_id = u.id
        WHERE s.project_id = $1
        ORDER BY s.submitted_at DESC NULLS LAST, s.created_at DESC`,
      [projectId],
    );
    return rows;
  },

  // ============ REVIEWS ============
  async addReview({
    submission_id,
    reviewer_user_id,
    score,
    decision,
    strengths,
    improvement_areas,
    feedback,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO project_reviews
         (submission_id, reviewer_user_id, score, decision,
          strengths, improvement_areas, feedback)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        submission_id,
        reviewer_user_id,
        score,
        decision,
        strengths,
        improvement_areas,
        feedback,
      ],
    );
    return row;
  },

  async addRevisionRequest({
    submission_id,
    review_id,
    requested_by,
    instructions,
    due_at,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO project_revision_requests
         (submission_id, review_id, requested_by, instructions, due_at)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [submission_id, review_id, requested_by, instructions, due_at],
    );
    return row;
  },

  async listRevisionRequests(submissionId) {
    const { rows } = await query(
      `SELECT rr.*, u.email AS requester_email
         FROM project_revision_requests rr
         JOIN users u ON u.id = rr.requested_by
        WHERE rr.submission_id = $1
        ORDER BY rr.created_at DESC`,
      [submissionId],
    );
    return rows;
  },

  async resolveRevisionRequests(submissionId) {
    await query(
      `UPDATE project_revision_requests
          SET status = 'resolved', resolved_at = NOW()
        WHERE submission_id = $1 AND status = 'open'`,
      [submissionId],
    );
  },

  // ============ STUDENT: ASSIGNED PROJECTS ============
  async listMyProjects(batchId, userId) {
    const { rows } = await query(
      `SELECT
         p.*,
         aa.due_at,
         (SELECT COUNT(*)::int FROM project_submissions s
            WHERE s.project_id = p.id AND s.user_id = $1) AS submission_count,
         (SELECT status FROM project_submissions s
            WHERE s.project_id = p.id AND s.user_id = $1
            ORDER BY submission_number DESC LIMIT 1) AS latest_status
       FROM projects p
       JOIN project_batch_assignments aa ON aa.project_id = p.id
       WHERE aa.batch_id = $2 AND p.status IN ('published','closed')
       ORDER BY aa.due_at NULLS LAST, p.created_at`,
      [userId, batchId],
    );
    return rows;
  },
};
