import { useEffect, useMemo, useState } from "react";
import { userService } from "../../services/user.service.js";
import { roleService } from "../../services/role.service.js";
import CreateUserModal from "./CreateUserModal.jsx";
import UserDetailDrawer from "./UserDetailDrawer.jsx";
import "./Users.css";

const STATUS_OPTIONS = [
  "",
  "active",
  "pending",
  "locked",
  "suspended",
  "disabled",
];

export default function Users() {
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [roleCode, setRoleCode] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [showCreate, setShowCreate] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Load roles once
  useEffect(() => {
    roleService
      .list()
      .then(setRoles)
      .catch(() => {});
  }, []);

  async function loadUsers() {
    setLoading(true);
    setError(null);
    try {
      const result = await userService.list({
        search: search || undefined,
        roleCode: roleCode || undefined,
        status: status || undefined,
        page,
        limit: 20,
      });
      if (!Array.isArray(result.data)) {
        throw new Error("Unexpected response from /api/users");
      }
      setUsers(result.data);
      setMeta(result.meta ?? { page: 1, total: 0, totalPages: 1 });
    } catch (err) {
      setError(err.message ?? "Failed to load users");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleCode, status, page]);

  function refreshAfterMutation() {
    loadUsers();
  }

  const empty = !loading && users.length === 0;

  return (
    <div className="users-page">
      <div className="users-container">
        <header className="users-header">
          <div>
            <h1 className="users-title">Users</h1>
            <p className="users-subtitle">
              Manage accounts, roles, and access for your community.
            </p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowCreate(true)}
          >
            + New user
          </button>
        </header>

        {error && <div className="users-alert users-alert--error">{error}</div>}

        <div className="users-filters">
          <div className="users-filter-group">
            <label className="users-filter-label" htmlFor="search">
              Search
            </label>
            <input
              id="search"
              className="form-input"
              type="search"
              placeholder="Email, first name, last name…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="users-filter-group">
            <label className="users-filter-label" htmlFor="roleCode">
              Role
            </label>
            <select
              id="roleCode"
              className="form-input"
              value={roleCode}
              onChange={(e) => {
                setRoleCode(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All roles</option>
              {roles.map((r) => (
                <option key={r.role_code} value={r.role_code}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="users-filter-group">
            <label className="users-filter-label" htmlFor="status">
              Status
            </label>
            <select
              id="status"
              className="form-input"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s : "All statuses"}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="users-table-wrap">
          {loading ? (
            <div className="users-empty">Loading users…</div>
          ) : empty ? (
            <div className="users-empty">No users match your filters.</div>
          ) : (
            <>
              <table className="users-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Roles</th>
                    <th>Status</th>
                    <th>Last login</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} onClick={() => setSelectedUserId(u.id)}>
                      <td>
                        <div className="users-email">{u.email}</div>
                        <div className="users-name">
                          {u.first_name} {u.last_name}
                        </div>
                      </td>
                      <td>
                        {u.roles.map((r) => (
                          <span
                            key={r}
                            className="users-badge users-badge--role"
                          >
                            {r}
                          </span>
                        ))}
                      </td>
                      <td>
                        <span
                          className={`users-status users-status--${u.account_status}`}
                        >
                          <span className="users-status-dot" />
                          {u.account_status}
                        </span>
                      </td>
                      <td>
                        {u.last_login_at
                          ? new Date(u.last_login_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="users-cards">
                {users.map((u) => (
                  <div
                    key={u.id}
                    className="users-card"
                    onClick={() => setSelectedUserId(u.id)}
                  >
                    <div className="users-card-header">
                      <div>
                        <div className="users-email">{u.email}</div>
                        <div className="users-name">
                          {u.first_name} {u.last_name}
                        </div>
                      </div>
                      <span
                        className={`users-status users-status--${u.account_status}`}
                      >
                        <span className="users-status-dot" />
                        {u.account_status}
                      </span>
                    </div>
                    <div className="users-card-body">
                      {u.roles.map((r) => (
                        <span key={r} className="users-badge users-badge--role">
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="users-pagination">
                <span>
                  Page {meta.page} of {meta.totalPages} · {meta.total} total
                </span>
                <div className="users-pagination-buttons">
                  <button
                    className="users-pagination-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    className="users-pagination-btn"
                    disabled={page >= meta.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {showCreate && (
        <CreateUserModal
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            refreshAfterMutation();
          }}
        />
      )}

      {selectedUserId && (
        <UserDetailDrawer
          userId={selectedUserId}
          onClose={() => setSelectedUserId(null)}
          onUpdated={() => {
            setSelectedUserId(null);
            refreshAfterMutation();
          }}
          onDeleted={() => {
            setSelectedUserId(null);
            refreshAfterMutation();
          }}
        />
      )}
    </div>
  );
}
