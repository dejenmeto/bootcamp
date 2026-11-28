import { useEffect, useState } from "react";
import { notificationService } from "../../services/notification.service.js";
import "./Notifications.css";

export default function AuditLog() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [entityType, setEntityType] = useState("");
  const [action, setAction] = useState("");

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await notificationService.listAudit({
        entityType: entityType || undefined,
        action: action || undefined,
        limit: 200,
      });
      setEntries(list);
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
  }, [entityType, action]);

  return (
    <div className="notif-page">
      <div className="notif-container">
        <h1 className="notif-title">Audit log</h1>
        <p className="notif-subtitle">
          Every change made by an admin, instructor, or system process.
        </p>

        {error && (
          <div
            style={{
              background: "var(--color-danger-soft)",
              color: "var(--color-danger)",
              padding: 12,
              borderRadius: 6,
              marginBottom: 16,
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        <div className="audit-filters">
          <div className="audit-filter-group">
            <label className="audit-filter-label">Entity type</label>
            <input
              className="form-input"
              placeholder="e.g. invoice, user, assessment"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
            />
          </div>
          <div className="audit-filter-group">
            <label className="audit-filter-label">Action</label>
            <input
              className="form-input"
              placeholder="e.g. create, update, delete"
              value={action}
              onChange={(e) => setAction(e.target.value)}
            />
          </div>
          <div />
        </div>

        {loading ? (
          <div className="bell-empty">Loading audit log…</div>
        ) : entries.length === 0 ? (
          <div className="bell-empty">
            No audit entries yet. Actions will appear here as you use the
            platform.
          </div>
        ) : (
          <div className="audit-table-wrap">
            <table className="audit-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Actor</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td style={{ fontSize: 11, whiteSpace: "nowrap" }}>
                      {new Date(e.created_at).toLocaleString()}
                    </td>
                    <td>
                      {e.first_name ? (
                        <div>
                          <div style={{ fontSize: 12 }}>
                            {e.first_name} {e.last_name}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "var(--color-text-muted)",
                            }}
                          >
                            {e.actor_email}
                          </div>
                        </div>
                      ) : (
                        <span
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {e.actor_email ?? "system"}
                        </span>
                      )}
                    </td>
                    <td>
                      <span className="audit-action">{e.action}</span>
                    </td>
                    <td>
                      <div className="audit-entity">{e.entity_type}</div>
                      <div
                        style={{
                          fontSize: 10,
                          color: "var(--color-text-muted)",
                          fontFamily: "ui-monospace",
                        }}
                      >
                        {e.entity_id?.slice(0, 8) ?? "—"}…
                      </div>
                    </td>
                    <td
                      style={{
                        fontSize: 11,
                        color: "var(--color-text-muted)",
                        fontFamily: "ui-monospace",
                      }}
                    >
                      {e.ip_address ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
