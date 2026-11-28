import { useEffect, useMemo, useState } from "react";
import { roleService, permissionService } from "../../services/role.service.js";
import { useAuth } from "../../context/AuthContext.jsx";
import "./Roles.css";

export default function Roles() {
  const { hasRole } = useAuth();
  const canEdit = hasRole("super_admin");

  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [draftPermissions, setDraftPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [rolesData, permsData] = await Promise.all([
          roleService.list(),
          permissionService.list(),
        ]);
        setRoles(rolesData);
        setPermissions(permsData);
        if (rolesData.length > 0) {
          setSelectedRoleId(rolesData[0].id);
          setDraftPermissions(rolesData[0].permissions);
        }
      } catch (err) {
        setError(err.message ?? "Failed to load roles");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) ?? null,
    [roles, selectedRoleId],
  );

  const permissionsByModule = useMemo(() => {
    const grouped = {};
    for (const p of permissions) {
      if (!grouped[p.module]) grouped[p.module] = [];
      grouped[p.module].push(p);
    }
    return grouped;
  }, [permissions]);

  function selectRole(role) {
    setSelectedRoleId(role.id);
    setDraftPermissions(role.permissions);
    setError(null);
    setSuccess(null);
  }

  function togglePermission(code) {
    setDraftPermissions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code],
    );
  }

  async function save() {
    if (!selectedRole) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const updated = await roleService.setPermissions(
        selectedRole.id,
        draftPermissions,
      );
      setRoles((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setDraftPermissions(updated.permissions);
      setSuccess("Role permissions updated.");
    } catch (err) {
      setError(err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="roles-page">
        <div className="roles-empty">Loading roles…</div>
      </div>
    );
  }

  const isSuperAdmin = selectedRole?.role_code === "super_admin";
  const disabled = !canEdit || isSuperAdmin || saving;

  return (
    <div className="roles-page">
      <div className="roles-container">
        <header className="roles-header">
          <h1 className="roles-title">Roles &amp; Permissions</h1>
          <p className="roles-subtitle">
            Define what each role can do. Only super administrators can modify
            permissions. The super_admin role is locked.
          </p>
        </header>

        {error && <div className="roles-alert roles-alert--error">{error}</div>}
        {success && (
          <div className="roles-alert roles-alert--success">{success}</div>
        )}

        <div className="roles-grid">
          <div className="roles-list">
            {roles.map((role) => (
              <button
                key={role.id}
                type="button"
                className={
                  "roles-list-item" +
                  (role.id === selectedRoleId ? " roles-list-item--active" : "")
                }
                onClick={() => selectRole(role)}
              >
                <span className="roles-list-name">{role.name}</span>
                <span className="roles-list-code">
                  {role.role_code} · {role.permissions.length} perms
                </span>
              </button>
            ))}
          </div>

          {selectedRole && (
            <div className="roles-panel">
              <div className="roles-panel-header">
                <h2 className="roles-panel-title">{selectedRole.name}</h2>
                <p className="roles-panel-desc">
                  {selectedRole.description || "No description"}
                </p>
              </div>

              {Object.entries(permissionsByModule).map(([module, perms]) => (
                <div key={module} className="roles-module">
                  <h3 className="roles-module-title">{module}</h3>
                  {perms.map((perm) => {
                    const checked = draftPermissions.includes(
                      perm.permission_code,
                    );
                    return (
                      <label key={perm.permission_code} className="roles-perm">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            togglePermission(perm.permission_code)
                          }
                          disabled={disabled}
                        />
                        <div className="roles-perm-body">
                          <span className="roles-perm-code">
                            {perm.permission_code}
                          </span>
                          {perm.description && (
                            <div className="roles-perm-desc">
                              {perm.description}
                            </div>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              ))}

              {isSuperAdmin && (
                <p className="roles-locked-note">
                  The super_admin role always has every permission and cannot be
                  modified.
                </p>
              )}

              {canEdit && !isSuperAdmin && (
                <div className="roles-actions">
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={save}
                    disabled={saving}
                  >
                    {saving ? "Saving…" : "Save permissions"}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{
                      borderColor: "var(--color-border-strong)",
                      background: "var(--color-surface)",
                      color: "var(--color-text)",
                    }}
                    onClick={() =>
                      setDraftPermissions(selectedRole.permissions)
                    }
                    disabled={saving}
                  >
                    Reset
                  </button>
                </div>
              )}

              {!canEdit && (
                <p className="roles-locked-note">
                  Only super administrators can edit permissions.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
