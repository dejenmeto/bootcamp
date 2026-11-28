import { query, withTransaction } from "../config/db.js";

export const resourceRepository = {
  async create({
    title,
    description,
    resource_type,
    file_id,
    external_url,
    content_text,
    provider,
    duration_seconds,
    created_by,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO learning_resources
         (title, description, resource_type, file_id, external_url,
          content_text, provider, duration_seconds, status, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'published', $9)
       RETURNING *`,
      [
        title,
        description,
        resource_type,
        file_id,
        external_url,
        content_text,
        provider,
        duration_seconds,
        created_by,
      ],
    );
    return row;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT r.*, f.original_name, f.mime_type, f.file_size
         FROM learning_resources r
         LEFT JOIN stored_files f ON f.id = r.file_id
        WHERE r.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async update(id, { title, description, duration_seconds }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE learning_resources
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              duration_seconds = COALESCE($4, duration_seconds),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, title, description, duration_seconds],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM learning_resources WHERE id = $1", [id]);
  },

  // ===== lesson attachment =====
  async attachToLesson(
    lessonId,
    resourceId,
    { sequence_number, is_required = false },
  ) {
    // If sequence_number not given, auto-assign at end
    let seq = sequence_number;
    if (seq == null) {
      const {
        rows: [{ max }],
      } = await query(
        "SELECT COALESCE(MAX(sequence_number), 0) AS max FROM lesson_resources WHERE lesson_id = $1",
        [lessonId],
      );
      seq = max + 1;
    }
    const {
      rows: [row],
    } = await query(
      `INSERT INTO lesson_resources
         (lesson_id, resource_id, sequence_number, is_required)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (lesson_id, resource_id) DO UPDATE
         SET sequence_number = EXCLUDED.sequence_number,
             is_required = EXCLUDED.is_required
       RETURNING *`,
      [lessonId, resourceId, seq, is_required],
    );
    return row;
  },

  async detachFromLesson(lessonId, resourceId) {
    await query(
      "DELETE FROM lesson_resources WHERE lesson_id = $1 AND resource_id = $2",
      [lessonId, resourceId],
    );
  },

  async reorderLessonResources(lessonId, orderedIds) {
    return withTransaction(async (client) => {
      // Step 1: offset all to a high temporary range to avoid unique conflicts
      await client.query(
        "UPDATE lesson_resources SET sequence_number = sequence_number + 1000 WHERE lesson_id = $1",
        [lessonId],
      );
      // Step 2: now safely assign the new sequence 1..N
      let seq = 1;
      for (const resourceId of orderedIds) {
        await client.query(
          "UPDATE lesson_resources SET sequence_number = $1 WHERE lesson_id = $2 AND resource_id = $3",
          [seq, lessonId, resourceId],
        );
        seq++;
      }
    });
  },

  async listLessonResources(lessonId) {
    const { rows } = await query(
      `SELECT
         r.*,
         lr.sequence_number,
         lr.is_required,
         f.original_name, f.mime_type, f.file_size
       FROM lesson_resources lr
       JOIN learning_resources r ON r.id = lr.resource_id
       LEFT JOIN stored_files f ON f.id = r.file_id
       WHERE lr.lesson_id = $1
       ORDER BY lr.sequence_number`,
      [lessonId],
    );
    return rows;
  },
};
