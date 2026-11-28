import { query, withTransaction } from "../config/db.js";

export const checklistRepository = {
  async create({
    title,
    description,
    checklist_type,
    phase_id,
    lesson_id,
    items,
    created_by,
  }) {
    return withTransaction(async (client) => {
      const {
        rows: [checklist],
      } = await client.query(
        `INSERT INTO checklists
           (title, description, checklist_type, phase_id, lesson_id, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [title, description, checklist_type, phase_id, lesson_id, created_by],
      );

      let seq = 1;
      for (const item of items) {
        await client.query(
          `INSERT INTO checklist_items
             (checklist_id, title, description, sequence_number, is_required)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            checklist.id,
            item.title,
            item.description ?? null,
            seq,
            item.is_required ?? true,
          ],
        );
        seq++;
      }

      return this.findById(checklist.id, client);
    });
  },

  async findById(id, client = null) {
    const runner = client ?? { query };
    const {
      rows: [checklist],
    } = await runner.query("SELECT * FROM checklists WHERE id = $1", [id]);
    if (!checklist) return null;

    const { rows: items } = await runner.query(
      `SELECT * FROM checklist_items
        WHERE checklist_id = $1
        ORDER BY sequence_number`,
      [id],
    );
    return { ...checklist, items };
  },

  async listByLesson(lessonId) {
    const { rows } = await query(
      "SELECT id FROM checklists WHERE lesson_id = $1 ORDER BY created_at",
      [lessonId],
    );
    return Promise.all(rows.map((r) => this.findById(r.id)));
  },

  async listByPhase(phaseId) {
    const { rows } = await query(
      "SELECT id FROM checklists WHERE phase_id = $1 ORDER BY created_at",
      [phaseId],
    );
    return Promise.all(rows.map((r) => this.findById(r.id)));
  },

  async update(id, { title, description }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE checklists
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, title, description],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM checklists WHERE id = $1", [id]);
  },

  async replaceItems(checklistId, items) {
    return withTransaction(async (client) => {
      await client.query(
        "DELETE FROM checklist_items WHERE checklist_id = $1",
        [checklistId],
      );
      let seq = 1;
      for (const item of items) {
        await client.query(
          `INSERT INTO checklist_items
             (checklist_id, title, description, sequence_number, is_required)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            checklistId,
            item.title,
            item.description ?? null,
            seq,
            item.is_required ?? true,
          ],
        );
        seq++;
      }
      return this.findById(checklistId, client);
    });
  },

  // ===== completions =====
  async getCompletions(checklistId, batchId, userId) {
    const { rows } = await query(
      `SELECT checklist_item_id, is_completed, completed_at
         FROM checklist_completions
        WHERE checklist_id = $1 AND batch_id = $2 AND user_id = $3`,
      [checklistId, batchId, userId],
    );
    const map = new Map();
    for (const r of rows) map.set(r.checklist_item_id, r);
    return map;
  },

  async setItemCompletion({
    checklistId,
    itemId,
    batchId,
    userId,
    isCompleted,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO checklist_completions
         (checklist_id, checklist_item_id, batch_id, user_id, is_completed, completed_at)
       VALUES ($1, $2, $3, $4, $5, CASE WHEN $5 THEN NOW() ELSE NULL END)
       ON CONFLICT (checklist_item_id, batch_id, user_id) DO UPDATE
         SET is_completed = EXCLUDED.is_completed,
             completed_at = CASE WHEN EXCLUDED.is_completed THEN NOW() ELSE NULL END,
             updated_at = NOW()
       RETURNING *`,
      [checklistId, itemId, batchId, userId, isCompleted],
    );
    return row;
  },
};
