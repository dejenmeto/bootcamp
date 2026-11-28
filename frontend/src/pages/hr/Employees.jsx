import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hrService } from "../../services/hr.service.js";
import { userService } from "../../services/user.service.js";
import "../programs/ProgramModal.css";
import "./HR.css";

const EMPLOYMENT_TYPES = [
  { value: "full_time", label: "Full time" },
  { value: "part_time", label: "Part time" },
  { value: "contract", label: "Contract" },
  { value: "temporary", label: "Temporary" },
  { value: "intern", label: "Intern" },
];

const STATUS_OPTIONS = ["", "active", "on_leave", "terminated", "suspended"];

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [emps, depts, usersRes] = await Promise.all([
        hrService.listEmployees({
          search: search || undefined,
          departmentId: deptFilter || undefined,
          status: statusFilter || undefined,
        }),
        hrService.listDepartments(),
        userService.list({ limit: 100 }),
      ]);
      setEmployees(emps);
      setDepartments(depts);
      setUsers(usersRes?.data ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, deptFilter, statusFilter]);

  function openCreate() {
    setEditing(null);
    setForm({
      user_id: "",
      employee_number: "EMP-" + Date.now().toString(36).toUpperCase(),
      department_id: "",
      employment_type: "full_time",
      job_title: "",
      hire_date: new Date().toISOString().slice(0, 10),
      salary_amount: "",
      salary_currency: "ETB",
      notes: "",
    });
    setShowForm(true);
  }

  function openEdit(e) {
    setEditing(e);
    setForm({
      department_id: e.department_id ?? "",
      employment_type: e.employment_type,
      job_title: e.job_title ?? "",
      hire_date: e.hire_date?.slice(0, 10) ?? "",
      salary_amount: e.salary_amount ?? "",
      employment_status: e.employment_status,
      notes: e.notes ?? "",
    });
    setShowForm(true);
  }

  async function submit(ev) {
    ev.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        const payload = {
          department_id: form.department_id || null,
          employment_type: form.employment_type,
          job_title: form.job_title.trim() || null,
          hire_date: form.hire_date,
          salary_amount:
            form.salary_amount === "" ? null : Number(form.salary_amount),
          employment_status:
            form.employment_status ?? editing.employment_status,
          notes: form.notes.trim() || null,
        };
        await hrService.updateEmployee(editing.id, payload);
        setSuccess("Employee updated.");
      } else {
        const payload = {
          user_id: form.user_id,
          employee_number: form.employee_number,
          department_id: form.department_id || null,
          employment_type: form.employment_type,
          job_title: form.job_title.trim() || null,
          hire_date: form.hire_date,
          salary_amount:
            form.salary_amount === "" ? null : Number(form.salary_amount),
          salary_currency: form.salary_currency,
          notes: form.notes.trim() || null,
        };
        await hrService.createEmployee(payload);
        setSuccess("Employee created.");
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(e) {
    if (!confirm(`Delete employee ${e.first_name} ${e.last_name}?`)) return;
    try {
      await hrService.deleteEmployee(e.id);
      setSuccess("Employee deleted.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="hr-page">
      <div className="hr-container">
        <div className="hr-tabs">
          <Link to="/hr/departments" className="hr-tab">
            Departments
          </Link>
          <Link to="/hr/employees" className="hr-tab hr-tab--active">
            Employees
          </Link>
          <Link to="/hr/leave" className="hr-tab">
            Leave requests
          </Link>
        </div>

        <header className="hr-header">
          <div>
            <h1 className="hr-title">Employees</h1>
            <p className="hr-subtitle">Your team members and their roles.</p>
          </div>
          <button className="hr-btn hr-btn--primary" onClick={openCreate}>
            + New employee
          </button>
        </header>

        {error && <div className="hr-alert hr-alert--error">{error}</div>}
        {success && <div className="hr-alert hr-alert--success">{success}</div>}

        <div className="hr-filters">
          <div className="hr-filter-group">
            <label className="hr-filter-label">Search</label>
            <input
              className="form-input"
              type="search"
              placeholder="Name, email, employee number…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="hr-filter-group">
            <label className="hr-filter-label">Department</label>
            <select
              className="form-input"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div className="hr-filter-group">
            <label className="hr-filter-label">Status</label>
            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s.replace("_", " ") : "All statuses"}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="hr-empty">Loading…</div>
        ) : employees.length === 0 ? (
          <div className="hr-empty">No employees yet.</div>
        ) : (
          <div className="hr-table-wrap">
            <table className="hr-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Job title</th>
                  <th>Hire date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {employees.map((e) => (
                  <tr key={e.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {e.first_name} {e.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {e.employee_number}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>{e.department_name ?? "—"}</td>
                    <td style={{ fontSize: 12 }}>{e.job_title ?? "—"}</td>
                    <td style={{ fontSize: 12 }}>
                      {e.hire_date?.slice(0, 10) ?? "—"}
                    </td>
                    <td>
                      <span
                        className={`hr-status hr-status--${e.employment_status}`}
                      >
                        {e.employment_status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          className="hr-btn hr-btn--sm"
                          onClick={() => openEdit(e)}
                        >
                          Edit
                        </button>
                        <button
                          className="hr-btn hr-btn--sm hr-btn--danger"
                          onClick={() => remove(e)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="pmodal-backdrop" onClick={() => setShowForm(false)}>
          <div
            className="pmodal-card"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pmodal-header">
              <h2 className="pmodal-title">
                {editing ? "Edit employee" : "New employee"}
              </h2>
              <button
                className="pmodal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={submit}>
              <div className="pmodal-body">
                {!editing && (
                  <>
                    <div className="pmodal-field">
                      <label className="form-label">User *</label>
                      <select
                        className="form-input"
                        value={form.user_id}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, user_id: e.target.value }))
                        }
                        required
                        disabled={saving}
                      >
                        <option value="">Select a user…</option>
                        {users.map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.first_name} {u.last_name} — {u.email}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="pmodal-field">
                      <label className="form-label">Employee number *</label>
                      <input
                        className="form-input"
                        value={form.employee_number}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            employee_number: e.target.value,
                          }))
                        }
                        required
                        disabled={saving}
                      />
                    </div>
                  </>
                )}

                <div className="pmodal-field">
                  <label className="form-label">Department</label>
                  <select
                    className="form-input"
                    value={form.department_id}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, department_id: e.target.value }))
                    }
                    disabled={saving}
                  >
                    <option value="">— none —</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 12,
                    gridTemplateColumns: "1fr 1fr",
                  }}
                >
                  <div className="pmodal-field">
                    <label className="form-label">Employment type *</label>
                    <select
                      className="form-input"
                      value={form.employment_type}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          employment_type: e.target.value,
                        }))
                      }
                      disabled={saving}
                    >
                      {EMPLOYMENT_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">Job title</label>
                    <input
                      className="form-input"
                      value={form.job_title}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, job_title: e.target.value }))
                      }
                      disabled={saving}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gap: 12,
                    gridTemplateColumns: "1fr 1fr",
                  }}
                >
                  <div className="pmodal-field">
                    <label className="form-label">Hire date *</label>
                    <input
                      className="form-input"
                      type="date"
                      value={form.hire_date}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, hire_date: e.target.value }))
                      }
                      required
                      disabled={saving}
                    />
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">Salary</label>
                    <input
                      className="form-input"
                      type="number"
                      value={form.salary_amount}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          salary_amount: e.target.value,
                        }))
                      }
                      placeholder="ETB amount"
                      disabled={saving}
                    />
                  </div>
                </div>

                {editing && (
                  <div className="pmodal-field">
                    <label className="form-label">Status</label>
                    <select
                      className="form-input"
                      value={form.employment_status}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          employment_status: e.target.value,
                        }))
                      }
                      disabled={saving}
                    >
                      <option value="active">Active</option>
                      <option value="on_leave">On leave</option>
                      <option value="suspended">Suspended</option>
                      <option value="terminated">Terminated</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="pmodal-footer">
                <button
                  type="button"
                  className="pmodal-btn"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pmodal-btn pmodal-btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving…"
                    : editing
                      ? "Save changes"
                      : "Create employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
