import { useState } from "react";
import { userService } from "../../services/user.service.js";
import "./UserModal.css";

const AVAILABLE_ROLES = ["instructor", "mentor", "student", "accountant", "hr"];

export default function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [roles, setRoles] = useState(["student"]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function toggleRole(role) {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const created = await userService.create({
        email: form.email.trim(),
        password: form.password,
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || null,
        roleCodes: roles,
      });
      onCreated(created);
    } catch (err) {
      setError(err.message ?? "Failed to create user");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Create user</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="modal-body">
            {error && (
              <div className="users-alert users-alert--error">{error}</div>
            )}

            <div className="modal-field" style={{ marginBottom: 12 }}>
              <label className="form-label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="form-input"
                type="email"
                name="email"
                value={form.email}
                onChange={onChange}
                required
                disabled={saving}
              />
            </div>

            <div className="modal-field" style={{ marginBottom: 12 }}>
              <label className="form-label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="form-input"
                type="password"
                name="password"
                value={form.password}
                onChange={onChange}
                required
                minLength={8}
                disabled={saving}
              />
              <span className="modal-role-hint">Minimum 8 characters</span>
            </div>

            <div className="modal-row modal-row--two">
              <div className="modal-field">
                <label className="form-label" htmlFor="firstName">
                  First name
                </label>
                <input
                  id="firstName"
                  className="form-input"
                  name="firstName"
                  value={form.firstName}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
              <div className="modal-field">
                <label className="form-label" htmlFor="lastName">
                  Last name
                </label>
                <input
                  id="lastName"
                  className="form-input"
                  name="lastName"
                  value={form.lastName}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
            </div>

            <div className="modal-field" style={{ marginTop: 12 }}>
              <label className="form-label" htmlFor="phone">
                Phone (optional)
              </label>
              <input
                id="phone"
                className="form-input"
                name="phone"
                value={form.phone}
                onChange={onChange}
                disabled={saving}
              />
            </div>

            <div className="modal-roles">
              <div className="modal-roles-label">Roles</div>
              {AVAILABLE_ROLES.map((role) => (
                <label key={role} className="modal-role-option">
                  <input
                    type="checkbox"
                    checked={roles.includes(role)}
                    onChange={() => toggleRole(role)}
                    disabled={saving}
                  />
                  {role}
                </label>
              ))}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="modal-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-btn modal-btn--primary"
              disabled={saving || roles.length === 0}
            >
              {saving ? "Creating…" : "Create user"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
