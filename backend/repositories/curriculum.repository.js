import { query, withTransaction } from "../config/db.js";

// ============ VERSIONS ============
export const versionRepository = {
  async listByProgram(programId) {
    const { rows } = await query(
      `SELECT
         v.*,
         (SELECT COUNT(*)::int FROM curriculum_phases p
            WHERE p.curriculum_version_id = v.id) AS phase_count
       FROM curriculum_versions v
       WHERE v.program_id = $1
       ORDER BY v.version_number DESC`,
      [programId],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         v.*,
         (SELECT COUNT(*)::int FROM curriculum_phases p
            WHERE p.curriculum_version_id = v.id) AS phase_count
       FROM curriculum_versions v
       WHERE v.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async nextVersionNumber(programId) {
    const {
      rows: [row],
    } = await query(
      "SELECT COALESCE(MAX(version_number), 0) + 1 AS next FROM curriculum_versions WHERE program_id = $1",
      [programId],
    );
    return row.next;
  },

  async create({ program_id, title, description, effective_from, created_by }) {
    const versionNumber = await this.nextVersionNumber(program_id);
    const {
      rows: [row],
    } = await query(
      `INSERT INTO curriculum_versions
         (program_id, version_number, title, description, effective_from, created_by)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        program_id,
        versionNumber,
        title,
        description,
        effective_from,
        created_by,
      ],
    );
    return row;
  },

  async update(id, { title, description, effective_from }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_versions
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              effective_from = COALESCE($4, effective_from),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, title, description, effective_from],
    );
    return row ?? null;
  },

  async publish(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_versions
          SET status = 'published',
              published_at = COALESCE(published_at, NOW()),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async archive(id) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_versions
          SET status = 'archived',
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM curriculum_versions WHERE id = $1", [id]);
  },
};

// ============ PHASES ============
export const phaseRepository = {
  async listByVersion(versionId) {
    const { rows } = await query(
      `SELECT
         p.*,
         (SELECT COUNT(*)::int FROM curriculum_weeks w
            WHERE w.phase_id = p.id) AS week_count
       FROM curriculum_phases p
       WHERE p.curriculum_version_id = $1
       ORDER BY p.sequence_number`,
      [versionId],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         p.*,
         (SELECT COUNT(*)::int FROM curriculum_weeks w
            WHERE w.phase_id = p.id) AS week_count
       FROM curriculum_phases p
       WHERE p.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async create({
    curriculum_version_id,
    title,
    description,
    sequence_number,
    completion_rules,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO curriculum_phases
         (curriculum_version_id, title, description, sequence_number, completion_rules)
       VALUES ($1, $2, $3, $4, COALESCE($5::jsonb, '{}'::jsonb))
       RETURNING *`,
      [
        curriculum_version_id,
        title,
        description,
        sequence_number,
        completion_rules ? JSON.stringify(completion_rules) : null,
      ],
    );
    return row;
  },

  async update(id, { title, description, sequence_number, completion_rules }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_phases
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              sequence_number = COALESCE($4, sequence_number),
              completion_rules = COALESCE($5::jsonb, completion_rules),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        title,
        description,
        sequence_number,
        completion_rules !== undefined
          ? JSON.stringify(completion_rules)
          : null,
      ],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM curriculum_phases WHERE id = $1", [id]);
  },
};
// ============ WEEKS ============
export const weekRepository = {
  async listByPhase(phaseId) {
    const { rows } = await query(
      `SELECT
         w.*,
         (SELECT COUNT(*)::int FROM curriculum_sessions s
            WHERE s.week_id = w.id) AS session_count
       FROM curriculum_weeks w
       WHERE w.phase_id = $1
       ORDER BY w.sequence_number`,
      [phaseId],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         w.*,
         (SELECT COUNT(*)::int FROM curriculum_sessions s
            WHERE s.week_id = w.id) AS session_count
       FROM curriculum_weeks w
       WHERE w.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async create({ phase_id, title, description, sequence_number }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO curriculum_weeks
         (phase_id, title, description, sequence_number)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [phase_id, title, description, sequence_number],
    );
    return row;
  },

  async update(id, { title, description, sequence_number }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_weeks
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              sequence_number = COALESCE($4, sequence_number),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, title, description, sequence_number],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM curriculum_weeks WHERE id = $1", [id]);
  },
};

// ============ SESSIONS ============
export const sessionRepository = {
  async listByWeek(weekId) {
    const { rows } = await query(
      `SELECT
         s.*,
         (SELECT COUNT(*)::int FROM curriculum_lessons l
            WHERE l.session_id = s.id) AS lesson_count
       FROM curriculum_sessions s
       WHERE s.week_id = $1
       ORDER BY s.sequence_number`,
      [weekId],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         s.*,
         (SELECT COUNT(*)::int FROM curriculum_lessons l
            WHERE l.session_id = s.id) AS lesson_count
       FROM curriculum_sessions s
       WHERE s.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async create({
    week_id,
    title,
    description,
    sequence_number,
    estimated_minutes,
    delivery_type,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO curriculum_sessions
         (week_id, title, description, sequence_number, estimated_minutes, delivery_type)
       VALUES ($1, $2, $3, $4, $5, COALESCE($6::varchar, 'self_paced'))
       RETURNING *`,
      [
        week_id,
        title,
        description,
        sequence_number,
        estimated_minutes,
        delivery_type,
      ],
    );
    return row;
  },

  async update(
    id,
    { title, description, sequence_number, estimated_minutes, delivery_type },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_sessions
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              sequence_number = COALESCE($4, sequence_number),
              estimated_minutes = COALESCE($5, estimated_minutes),
              delivery_type = COALESCE($6::varchar, delivery_type),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        title,
        description,
        sequence_number,
        estimated_minutes,
        delivery_type,
      ],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM curriculum_sessions WHERE id = $1", [id]);
  },
};

// ============ LESSONS ============
export const lessonRepository = {
  async listBySession(sessionId) {
    const { rows } = await query(
      `SELECT * FROM curriculum_lessons
        WHERE session_id = $1
        ORDER BY sequence_number`,
      [sessionId],
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query("SELECT * FROM curriculum_lessons WHERE id = $1", [id]);
    return row ?? null;
  },

  async create({
    session_id,
    title,
    description,
    content,
    sequence_number,
    estimated_minutes,
    is_required,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO curriculum_lessons
         (session_id, title, description, content, sequence_number, estimated_minutes, is_required)
       VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::boolean, TRUE))
       RETURNING *`,
      [
        session_id,
        title,
        description,
        content,
        sequence_number,
        estimated_minutes,
        is_required,
      ],
    );
    return row;
  },

  async update(
    id,
    {
      title,
      description,
      content,
      sequence_number,
      estimated_minutes,
      is_required,
    },
  ) {
    const {
      rows: [row],
    } = await query(
      `UPDATE curriculum_lessons
          SET title = COALESCE($2, title),
              description = COALESCE($3, description),
              content = COALESCE($4, content),
              sequence_number = COALESCE($5, sequence_number),
              estimated_minutes = COALESCE($6, estimated_minutes),
              is_required = COALESCE($7::boolean, is_required),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        title,
        description,
        content,
        sequence_number,
        estimated_minutes,
        is_required,
      ],
    );
    return row ?? null;
  },

  async deleteById(id) {
    await query("DELETE FROM curriculum_lessons WHERE id = $1", [id]);
  },
};

// ============ TREE (composite read) ============
export const curriculumTreeRepository = {
  async getByVersion(versionId) {
    const {
      rows: [version],
    } = await query("SELECT * FROM curriculum_versions WHERE id = $1", [
      versionId,
    ]);
    if (!version) return null;

    const { rows: phases } = await query(
      "SELECT * FROM curriculum_phases WHERE curriculum_version_id = $1 ORDER BY sequence_number",
      [versionId],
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
            "SELECT * FROM curriculum_lessons WHERE session_id = ANY($1) ORDER BY sequence_number",
            [sessionIds],
          )
        ).rows
      : [];

    // groupBy returns Map<parentKey, childArray[]>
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
};

function groupBy(rows, key) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], []);
    map.get(row[key]).push(row);
  }
  return map;
}

function group(rows, key) {
  const map = new Map();
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], []);
    map.get(row[key]).push(row);
  }
  return [...map.entries()];
}
