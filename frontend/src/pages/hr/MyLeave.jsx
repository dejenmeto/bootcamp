import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { hrService } from "../../services/hr.service.js";
import "../programs/ProgramModal.css";
import "./HR.css";

const LEAVE_TYPES = [
  { value: "annual", label: "Annual leave" },
  { value: "sick", label: "Sick leave" },
  { value: "unpaid", label: "Unpaid leave" },
  { value: "maternity", label: "Maternity leave" },
  { value: "paternity", label: "Paternity leave" },
  { value: "bereavement", label: "Bereavement leave" },
  { value: "other", label: "Other" },
];

export default function MyLeave() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    leave_type: "annual",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await hrService.listMyLeave();
      setRequests(list);
    } catch (err) {
      // "not an employee" is a valid case — show a friendly message
      setError(err.message);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await hrService.requestLeave({
        leave_type: form.leave_type,
        start_date: form.start_date,
        end_date: form.end_date,
        reason: form.reason.trim() || null,
      });
      setSuccess("Leave request submitted.");
      setShowForm(false);
      setForm({
        leave_type: "annual",
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        reason: "",
      });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="hr-page">
      <div className="hr-container">
        <header className="hr-header">
          <div>
            <h1 className="hr-title">My leave requests</h1>
            <p className="hr-subtitle">
              Request time off and view your history.
            </p>
          </div>
          <button
            className="hr-btn hr-btn--primary"
            onClick={() => {
              setShowForm(true);
              setError(null);
              setSuccess(null);
            }}
          >
            + Request leave
          </button>
        </header>

        {error && <div className="hr-alert hr-alert--error">{error}</div>}
        {success && <div className="hr-alert hr-alert--success">{success}</div>}

        {loading ? (
          <div className="hr-empty">Loading…</div>
        ) : requests.length === 0 ? (
          <div className="hr-empty">
            You haven't requested any leave yet.
            <div style={{ marginTop: 12 }}>
              <button
                className="hr-btn hr-btn--primary"
                onClick={() => setShowForm(true)}
              >
                Request leave
              </button>
            </div>
          </div>
        ) : (
          <div className="hr-table-wrap">
            <table className="hr-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Reason</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Review notes</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td style={{ textTransform: "capitalize" }}>
                      {r.leave_type}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {r.start_date?.slice(0, 10)} → {r.end_date?.slice(0, 10)}
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 220 }}>
                      {r.reason ?? "—"}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(r.requested_at).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`hr-status hr-status--${r.status}`}>
                        {r.status}
                      </span>
                    </td>
                    <td
                      style={{ fontSize: 12, color: "var(--color-text-muted)" }}
                    >
                      {r.review_notes ?? "—"}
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
              <h2 className="pmodal-title">Request leave</h2>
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
                  <label className="form-label">Leave type *</label>
                  <select
                    className="form-input"
                    value={form.leave_type}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, leave_type: e.target.value }))
                    }
                    disabled={saving}
                  >
                    {LEAVE_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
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
                    <label className="form-label">Start date *</label>
                    <input
                      className="form-input"
                      type="date"
                      value={form.start_date}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, start_date: e.target.value }))
                      }
                      required
                      disabled={saving}
                    />
                  </div>
                  <div className="pmodal-field">
                    <label className="form-label">End date *</label>
                    <input
                      className="form-input"
                      type="date"
                      value={form.end_date}
                      min={form.start_date}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, end_date: e.target.value }))
                      }
                      required
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="pmodal-field">
                  <label className="form-label">Reason</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.reason}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, reason: e.target.value }))
                    }
                    disabled={saving}
                    placeholder="Briefly explain your leave request"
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
                  {saving ? "Submitting…" : "Submit request"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
