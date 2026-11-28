import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hrService } from "../../services/hr.service.js";
import "../programs/ProgramModal.css";
import "./HR.css";

export default function Departments() {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", code: "", description: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setDepartments(await hrService.listDepartments());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({ name: "", code: "", description: "" });
    setShowForm(true);
  }

  function openEdit(d) {
    setEditing(d);
    setForm({ name: d.name, code: d.code, description: d.description ?? "" });
    setShowForm(true);
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        description: form.description.trim() || null,
      };
      if (editing) {
        await hrService.updateDepartment(editing.id, payload);
        setSuccess("Department updated.");
      } else {
        await hrService.createDepartment(payload);
        setSuccess("Department created.");
      }
      setShowForm(false);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(d) {
    if (
      !confirm(
        `Delete "${d.name}"? Employees in this department will be unassigned.`,
      )
    )
      return;
    try {
      await hrService.deleteDepartment(d.id);
      setSuccess("Department deleted.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="hr-page">
      <div className="hr-container">
        <div className="hr-tabs">
          <Link to="/hr/departments" className="hr-tab hr-tab--active">
            Departments
          </Link>
          <Link to="/hr/employees" className="hr-tab">
            Employees
          </Link>
          <Link to="/hr/leave" className="hr-tab">
            Leave requests
          </Link>
        </div>

        <header className="hr-header">
          <div>
            <h1 className="hr-title">Departments</h1>
            <p className="hr-subtitle">Organizational units for your team.</p>
          </div>
          <button className="hr-btn hr-btn--primary" onClick={openCreate}>
            + New department
          </button>
        </header>

        {error && <div className="hr-alert hr-alert--error">{error}</div>}
        {success && <div className="hr-alert hr-alert--success">{success}</div>}

        {loading ? (
          <div className="hr-empty">Loading…</div>
        ) : departments.length === 0 ? (
          <div className="hr-empty">
            No departments yet. Create your first one.
          </div>
        ) : (
          <div className="hr-table-wrap">
            <table className="hr-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Code</th>
                  <th>Manager</th>
                  <th>Employees</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{d.name}</div>
                      {d.description && (
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {d.description}
                        </div>
                      )}
                    </td>
                    <td style={{ fontFamily: "ui-monospace", fontSize: 12 }}>
                      {d.code}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {d.manager_first_name
                        ? `${d.manager_first_name} ${d.manager_last_name}`
                        : "—"}
                    </td>
                    <td>{d.employee_count}</td>
                    <td>
                      <span className={`hr-status hr-status--${d.status}`}>
                        {d.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          className="hr-btn hr-btn--sm"
                          onClick={() => openEdit(d)}
                        >
                          Edit
                        </button>
                        <button
                          className="hr-btn hr-btn--sm hr-btn--danger"
                          onClick={() => remove(d)}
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
          <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pmodal-header">
              <h2 className="pmodal-title">
                {editing ? "Edit department" : "New department"}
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
                <div className="pmodal-field">
                  <label className="form-label">Name *</label>
                  <input
                    className="form-input"
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    required
                    disabled={saving}
                  />
                </div>
                <div className="pmodal-field">
                  <label className="form-label">Code *</label>
                  <input
                    className="form-input"
                    value={form.code}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, code: e.target.value }))
                    }
                    required
                    pattern="[A-Za-z0-9_\-]+"
                    disabled={saving}
                  />
                </div>
                <div className="pmodal-field">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    disabled={saving}
                  />
                </div>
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
                      : "Create department"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
