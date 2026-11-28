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

const STATUS_OPTIONS = ["", "pending", "approved", "rejected", "cancelled"];

export default function LeaveRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [reviewTarget, setReviewTarget] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const list = await hrService.listAllLeave({
        status: statusFilter || undefined,
      });
      setRequests(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [statusFilter]);

  return (
    <div className="hr-page">
      <div className="hr-container">
        <div className="hr-tabs">
          <Link to="/hr/departments" className="hr-tab">
            Departments
          </Link>
          <Link to="/hr/employees" className="hr-tab">
            Employees
          </Link>
          <Link to="/hr/leave" className="hr-tab hr-tab--active">
            Leave requests
          </Link>
        </div>

        <header className="hr-header">
          <div>
            <h1 className="hr-title">Leave requests</h1>
            <p className="hr-subtitle">Review and approve employee time off.</p>
          </div>
        </header>

        {error && <div className="hr-alert hr-alert--error">{error}</div>}
        {success && <div className="hr-alert hr-alert--success">{success}</div>}

        <div
          className="hr-filters"
          style={{ gridTemplateColumns: "1fr auto auto" }}
        >
          <div className="hr-filter-group">
            <label className="hr-filter-label">Status</label>
            <select
              className="form-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s : "All statuses"}
                </option>
              ))}
            </select>
          </div>
          <div />
          <div />
        </div>

        {loading ? (
          <div className="hr-empty">Loading…</div>
        ) : requests.length === 0 ? (
          <div className="hr-empty">No leave requests.</div>
        ) : (
          <div className="hr-table-wrap">
            <table className="hr-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Type</th>
                  <th>Period</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {r.first_name} {r.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {r.department_name ?? "—"}
                      </div>
                    </td>
                    <td style={{ textTransform: "capitalize", fontSize: 12 }}>
                      {r.leave_type}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {r.start_date?.slice(0, 10)} → {r.end_date?.slice(0, 10)}
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 200 }}>
                      {r.reason?.slice(0, 80) ?? "—"}
                    </td>
                    <td>
                      <span className={`hr-status hr-status--${r.status}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      {r.status === "pending" && (
                        <button
                          className="hr-btn hr-btn--sm hr-btn--primary"
                          onClick={() => setReviewTarget(r)}
                        >
                          Review
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reviewTarget && (
        <ReviewModal
          request={reviewTarget}
          onClose={() => setReviewTarget(null)}
          onDone={(msg) => {
            setReviewTarget(null);
            setSuccess(msg);
            load();
          }}
        />
      )}
    </div>
  );
}

function ReviewModal({ request, onClose, onDone }) {
  const [status, setStatus] = useState("approved");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await hrService.reviewLeave(request.id, {
        status,
        review_notes: notes.trim() || null,
      });
      onDone(`Leave ${status}.`);
    } catch (err) {
      alert(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">Review leave request</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="pmodal-body">
            <div
              style={{
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 6,
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              <div>
                <strong>
                  {request.first_name} {request.last_name}
                </strong>
              </div>
              <div style={{ color: "var(--color-text-muted)", marginTop: 4 }}>
                {request.leave_type} · {request.start_date?.slice(0, 10)} →{" "}
                {request.end_date?.slice(0, 10)}
              </div>
              {request.reason && (
                <div style={{ marginTop: 8, fontSize: 12 }}>
                  {request.reason}
                </div>
              )}
            </div>

            <div className="pmodal-field">
              <label className="form-label">Decision *</label>
              <select
                className="form-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                disabled={saving}
              >
                <option value="approved">Approve</option>
                <option value="rejected">Reject</option>
                <option value="cancelled">Cancel</option>
              </select>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={saving}
              />
            </div>
          </div>
          <div className="pmodal-footer">
            <button
              type="button"
              className="pmodal-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pmodal-btn pmodal-btn--primary"
              disabled={saving}
            >
              {saving ? "Saving…" : "Submit decision"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
