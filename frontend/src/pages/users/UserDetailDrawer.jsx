import { useEffect, useState } from "react";
import { userService } from "../../services/user.service.js";
import "./UserModal.css";

const AVAILABLE_ROLES = [
  "super_admin",
  "instructor",
  "mentor",
  "student",
  "accountant",
  "hr",
];

const STATUS_OPTIONS = ["active", "pending", "locked", "suspended", "disabled"];

export default function UserDetailDrawer({
  userId,
  onClose,
  onUpdated,
  onDeleted,
}) {
  const [user, setUser] = useState(null);
  const [roles, setRoles] = useState([]);
  const [status, setStatus] = useState("active");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null); // Added this!

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const data = await userService.getById(userId);
        if (!alive) return;
        setUser(data);
        setRoles(data.roles);
        setStatus(data.account_status);
      } catch (err) {
        if (alive) setError(err.message ?? "Failed to load user");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId]);

  function toggleRole(role) {
    setRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await userService.setRoles(userId, roles);
      if (status !== user.account_status) {
        await userService.update(userId, { account_status: status });
      }
      onUpdated();
    } catch (err) {
      setError(err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!confirm(`Delete user ${user?.email}? This cannot be undone.`)) return;
    setDeleting(true);
    setError(null);
    try {
      await userService.delete(userId);
      onDeleted();
    } catch (err) {
      setError(err.message ?? "Failed to delete");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">
            {loading ? "Loading…" : (user?.email ?? "User")}
          </h2>
          <button className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="modal-body">
          {error && (
            <div className="users-alert users-alert--error">{error}</div>
          )}
          {success && (
            <div className="users-alert users-alert--success">{success}</div>
          )}
          {loading && (
            <div style={{ color: "var(--color-text-muted)" }}>
              Loading user…
            </div>
          )}

          {user && !loading && (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 18, fontWeight: 600 }}>
                  {user.first_name} {user.last_name}
                </div>
                <div style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
                  Joined {new Date(user.created_at).toLocaleDateString()}
                  {user.last_login_at &&
                    ` · Last login ${new Date(user.last_login_at).toLocaleDateString()}`}
                </div>
              </div>

              <div className="modal-field" style={{ marginBottom: 16 }}>
                <label className="form-label">Account status</label>
                <select
                  className="form-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={saving || deleting}
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-roles">
                <div className="modal-roles-label">Roles</div>
                {AVAILABLE_ROLES.map((role) => (
                  <label key={role} className="modal-role-option">
                    <input
                      type="checkbox"
                      checked={roles.includes(role)}
                      onChange={() => toggleRole(role)}
                      disabled={saving || deleting}
                    />
                    {role}
                  </label>
                ))}
                {roles.includes("super_admin") && (
                  <div className="modal-role-hint">
                    At least one super_admin must exist at all times.
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: 16,
                  fontSize: 12,
                  color: "var(--color-text-muted)",
                }}
              >
                Permissions ({user.permissions.length}):{" "}
                {user.permissions.join(", ")}
              </div>
            </>
          )}
        </div>

        <div
          className="modal-footer"
          style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}
        >
          {/* Left side: Delete & Reactivate */}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="modal-btn modal-danger"
              onClick={remove}
              disabled={deleting || saving || loading}
            >
              {deleting ? "Deleting…" : "Delete"}
            </button>

            {/* Show Reactivate button ONLY if the account is disabled */}
            {user?.account_status === "disabled" && (
              <button
                type="button"
                className="modal-btn"
                style={{
                  background: "#16a34a",
                  color: "white",
                  borderColor: "#16a34a",
                }}
                onClick={async () => {
                  if (
                    !confirm(
                      "Reactivate this account? They will be able to log in again.",
                    )
                  )
                    return;
                  try {
                    await userService.reactivate(user.id);
                    setSuccess("Account reactivated successfully.");
                    onUpdated(); // Refreshes the parent list
                  } catch (err) {
                    setError(err.message || "Failed to reactivate");
                  }
                }}
                disabled={saving || deleting || loading}
              >
                Reactivate
              </button>
            )}
          </div>

          {/* Right side: Cancel & Save */}
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="modal-btn"
              onClick={onClose}
              disabled={saving || deleting}
            >
              Cancel
            </button>
            <button
              type="button"
              className="modal-btn modal-btn--primary"
              onClick={save}
              disabled={saving || deleting || loading || roles.length === 0}
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
