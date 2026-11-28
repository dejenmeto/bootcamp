import { query, withTransaction } from "../config/db.js";

export const programRepository = {
  // ----- categories -----
  async listCategories() {
    const { rows } = await query(
      `SELECT
         c.id, c.name, c.code, c.description, c.status,
         c.created_at, c.updated_at,
         COALESCE(
           (SELECT COUNT(*)::int FROM program_category_assignments a
             WHERE a.category_id = c.id),
           0
         ) AS program_count
       FROM program_categories c
       ORDER BY c.name`,
    );
    return rows;
  },

  async findCategoryById(id) {
    const {
      rows: [row],
    } = await query("SELECT * FROM program_categories WHERE id = $1", [id]);
    return row ?? null;
  },

  async createCategory({ name, code, description }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO program_categories (name, code, description)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, code, description],
    );
    return row;
  },

  async updateCategory(id, { name, code, description, status }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE program_categories
          SET name = COALESCE($2, name),
              code = COALESCE($3, code),
              description = COALESCE($4, description),
              status = COALESCE($5, status),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, name, code, description, status],
    );
    return row ?? null;
  },

  async deleteCategory(id) {
    await query("DELETE FROM program_categories WHERE id = $1", [id]);
  },

  // ----- programs -----
  async list({ search, status, categoryId, limit, offset }) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (search) {
      conditions.push(`(p.name ILIKE $${i} OR p.code ILIKE $${i})`);
      values.push(`%${search}%`);
      i++;
    }
    if (status) {
      conditions.push(`p.status = $${i}`);
      values.push(status);
      i++;
    }
    if (categoryId) {
      conditions.push(
        `EXISTS (SELECT 1 FROM program_category_assignments a
                  WHERE a.program_id = p.id AND a.category_id = $${i})`,
      );
      values.push(categoryId);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const countResult = await query(
      `SELECT COUNT(*)::int AS total FROM programs p ${where}`,
      values,
    );
    const total = countResult.rows[0]?.total ?? 0;

    const { rows } = await query(
      `SELECT
         p.*,
         COALESCE(
           (SELECT json_agg(json_build_object('id', c.id, 'name', c.name, 'code', c.code)
                            ORDER BY c.name)
              FROM program_category_assignments a
              JOIN program_categories c ON c.id = a.category_id
             WHERE a.program_id = p.id),
           '[]'::json
         ) AS categories
       FROM programs p
       ${where}
       ORDER BY p.created_at DESC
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
         p.*,
         COALESCE(
           (SELECT json_agg(json_build_object('id', c.id, 'name', c.name, 'code', c.code)
                            ORDER BY c.name)
              FROM program_category_assignments a
              JOIN program_categories c ON c.id = a.category_id
             WHERE a.program_id = p.id),
           '[]'::json
         ) AS categories
       FROM programs p
       WHERE p.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findByCode(code) {
    const {
      rows: [row],
    } = await query("SELECT id, code FROM programs WHERE code = $1", [code]);
    return row ?? null;
  },

  async create({
    name,
    code,
    description,
    objectives,
    duration_weeks,
    delivery_mode,
    categoryIds,
    created_by,
  }) {
    return withTransaction(async (client) => {
      const {
        rows: [program],
      } = await client.query(
        `INSERT INTO programs
   (name, code, description, objectives, duration_weeks, delivery_mode, created_by)
 VALUES ($1, $2, $3, $4, $5, COALESCE($6::varchar, 'hybrid'), $7)
 RETURNING *`,
        [
          name,
          code,
          description,
          objectives,
          duration_weeks,
          delivery_mode,
          created_by,
        ],
      );

      if (categoryIds?.length) {
        for (const categoryId of categoryIds) {
          await client.query(
            `INSERT INTO program_category_assignments (program_id, category_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [program.id, categoryId],
          );
        }
      }

      return program;
    });
  },

  async update(
    id,
    {
      name,
      code,
      description,
      objectives,
      duration_weeks,
      delivery_mode,
      categoryIds,
    },
  ) {
    return withTransaction(async (client) => {
      const {
        rows: [program],
      } = await client.query(
        `UPDATE programs
            SET name = COALESCE($2, name),
                code = COALESCE($3, code),
                description = COALESCE($4, description),
                objectives = COALESCE($5, objectives),
                duration_weeks = COALESCE($6, duration_weeks),
                delivery_mode = COALESCE($7, delivery_mode),
                updated_at = NOW()
          WHERE id = $1
          RETURNING *`,
        [
          id,
          name,
          code,
          description,
          objectives,
          duration_weeks,
          delivery_mode,
        ],
      );

      if (Array.isArray(categoryIds)) {
        await client.query(
          "DELETE FROM program_category_assignments WHERE program_id = $1",
          [id],
        );
        for (const categoryId of categoryIds) {
          await client.query(
            `INSERT INTO program_category_assignments (program_id, category_id)
             VALUES ($1, $2) ON CONFLICT DO NOTHING`,
            [id, categoryId],
          );
        }
      }

      return program;
    });
  },

  async setStatus(id, status) {
    const {
      rows: [row],
    } = await query(
      `UPDATE programs
        SET status = $2::varchar,
            published_at = CASE
              WHEN $2::varchar = 'published'
                THEN COALESCE(published_at, NOW())
              ELSE published_at
            END,
            updated_at = NOW()
      WHERE id = $1
      RETURNING *`,
      [id, status],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM programs WHERE id = $1", [id]);
  },
  async hardDelete(programId) {
    return withTransaction(async (client) => {
      // 1. Delete Batches and their children
      await client.query(
        `DELETE FROM batch_enrollments WHERE batch_id IN (SELECT id FROM batches WHERE program_id = $1)`,
        [programId],
      );
      await client.query(
        `DELETE FROM batch_staff_assignments WHERE batch_id IN (SELECT id FROM batches WHERE program_id = $1)`,
        [programId],
      );
      await client.query(
        `DELETE FROM student_groups WHERE batch_id IN (SELECT id FROM batches WHERE program_id = $1)`,
        [programId],
      );
      await client.query(
        `DELETE FROM live_sessions WHERE batch_id IN (SELECT id FROM batches WHERE program_id = $1)`,
        [programId],
      );
      await client.query(`DELETE FROM batches WHERE program_id = $1`, [
        programId,
      ]);

      // 2. Delete Curriculum (Phases, Weeks, etc. cascade automatically if FK is set, but we'll do it manually just in case)
      await client.query(
        `DELETE FROM curriculum_versions WHERE program_id = $1`,
        [programId],
      );

      // 3. Delete Admissions / Registrations
      await client.query(
        `DELETE FROM program_registrations WHERE program_id = $1`,
        [programId],
      );

      // 4. Delete Fee Structures
      await client.query(`DELETE FROM fee_structures WHERE program_id = $1`, [
        programId,
      ]);

      // 5. Finally, delete the Program itself
      await client.query(`DELETE FROM programs WHERE id = $1`, [programId]);
    });
  },
};
