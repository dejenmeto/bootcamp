import { query } from "../config/db.js";

export const departmentRepository = {
  async list() {
    const { rows } = await query(
      `SELECT
         d.*,
         u.email AS manager_email,
         up.first_name AS manager_first_name,
         up.last_name AS manager_last_name,
         (SELECT COUNT(*)::int FROM employees e
            WHERE e.department_id = d.id AND e.employment_status = 'active') AS employee_count
       FROM departments d
       LEFT JOIN users u ON u.id = d.manager_user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       ORDER BY d.name`,
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(`SELECT * FROM departments WHERE id = $1`, [id]);
    return row ?? null;
  },

  async create({ name, code, description, manager_user_id }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO departments (name, code, description, manager_user_id)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, code, description ?? null, manager_user_id ?? null],
    );
    return row;
  },

  async update(id, { name, code, description, manager_user_id, status }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE departments
          SET name = COALESCE($2, name),
              code = COALESCE($3, code),
              description = COALESCE($4, description),
              manager_user_id = COALESCE($5, manager_user_id),
              status = COALESCE($6::varchar, status),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [id, name, code, description, manager_user_id, status],
    );
    return row ?? null;
  },

  async delete(id) {
    await query("DELETE FROM departments WHERE id = $1", [id]);
  },
};

export const employeeRepository = {
  async list({ departmentId, status, search } = {}) {
    const conditions = [];
    const values = [];
    let i = 1;

    if (departmentId) {
      conditions.push(`e.department_id = $${i}`);
      values.push(departmentId);
      i++;
    }
    if (status) {
      conditions.push(`e.employment_status = $${i}`);
      values.push(status);
      i++;
    }
    if (search) {
      conditions.push(
        `(u.email ILIKE $${i} OR up.first_name ILIKE $${i} OR up.last_name ILIKE $${i} OR e.employee_number ILIKE $${i})`,
      );
      values.push(`%${search}%`);
      i++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         e.*,
         u.email,
         up.first_name, up.last_name,
         d.name AS department_name,
         d.code AS department_code
       FROM employees e
       JOIN users u ON u.id = e.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN departments d ON d.id = e.department_id
       ${where}
       ORDER BY e.hire_date DESC`,
      values,
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         e.*,
         u.email,
         up.first_name, up.last_name,
         d.name AS department_name
       FROM employees e
       JOIN users u ON u.id = e.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN departments d ON d.id = e.department_id
       WHERE e.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async findByUserId(userId) {
    const {
      rows: [row],
    } = await query("SELECT * FROM employees WHERE user_id = $1", [userId]);
    return row ?? null;
  },

  async create({
    user_id,
    employee_number,
    department_id,
    employment_type,
    job_title,
    hire_date,
    salary_amount,
    salary_currency,
    notes,
  }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO employees
         (user_id, employee_number, department_id, employment_type, job_title,
          hire_date, salary_amount, salary_currency, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, 'ETB'), $9)
       RETURNING *`,
      [
        user_id,
        employee_number,
        department_id ?? null,
        employment_type,
        job_title ?? null,
        hire_date,
        salary_amount ?? null,
        salary_currency,
        notes ?? null,
      ],
    );
    return row;
  },

  async update(id, data) {
    const {
      rows: [row],
    } = await query(
      `UPDATE employees
          SET department_id = COALESCE($2, department_id),
              employment_type = COALESCE($3::varchar, employment_type),
              job_title = COALESCE($4, job_title),
              hire_date = COALESCE($5, hire_date),
              termination_date = COALESCE($6, termination_date),
              salary_amount = COALESCE($7, salary_amount),
              employment_status = COALESCE($8::varchar, employment_status),
              notes = COALESCE($9, notes),
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [
        id,
        data.department_id,
        data.employment_type,
        data.job_title,
        data.hire_date,
        data.termination_date,
        data.salary_amount,
        data.employment_status,
        data.notes,
      ],
    );
    return row ?? null;
  },

  async delete(id) {
    await query("DELETE FROM employees WHERE id = $1", [id]);
  },
};

export const leaveRepository = {
  async listForEmployee(employeeId) {
    const { rows } = await query(
      `SELECT
         lr.*,
         u.email AS reviewer_email
       FROM leave_requests lr
       LEFT JOIN users u ON u.id = lr.reviewed_by_user_id
       WHERE lr.employee_id = $1
       ORDER BY lr.requested_at DESC`,
      [employeeId],
    );
    return rows;
  },

  async listAll({ status } = {}) {
    const conditions = [];
    const values = [];
    let i = 1;
    if (status) {
      conditions.push(`lr.status = $${i}`);
      values.push(status);
      i++;
    }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT
         lr.*,
         e.employee_number,
         u.email,
         up.first_name, up.last_name,
         d.name AS department_name
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       JOIN users u ON u.id = e.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       LEFT JOIN departments d ON d.id = e.department_id
       ${where}
       ORDER BY lr.requested_at DESC`,
      values,
    );
    return rows;
  },

  async findById(id) {
    const {
      rows: [row],
    } = await query(
      `SELECT
         lr.*,
         e.employee_number,
         u.email,
         up.first_name, up.last_name
       FROM leave_requests lr
       JOIN employees e ON e.id = lr.employee_id
       JOIN users u ON u.id = e.user_id
       LEFT JOIN user_profiles up ON up.user_id = u.id
       WHERE lr.id = $1`,
      [id],
    );
    return row ?? null;
  },

  async create({ employee_id, leave_type, start_date, end_date, reason }) {
    const {
      rows: [row],
    } = await query(
      `INSERT INTO leave_requests
         (employee_id, leave_type, start_date, end_date, reason)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [employee_id, leave_type, start_date, end_date, reason ?? null],
    );
    return row;
  },

  async review(id, { status, reviewed_by_user_id, review_notes }) {
    const {
      rows: [row],
    } = await query(
      `UPDATE leave_requests
          SET status = $2::varchar,
              reviewed_by_user_id = $3,
              reviewed_at = NOW(),
              review_notes = COALESCE($4, review_notes)
        WHERE id = $1
        RETURNING *`,
      [id, status, reviewed_by_user_id, review_notes],
    );
    return row ?? null;
  },
};
