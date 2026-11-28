import { useEffect, useState } from "react";
import { liveSessionService } from "../../services/live-session.service.js";
import SessionFormModal from "./SessionFormModal.jsx";
import AttendanceModal from "./AttendanceModal.jsx";
import "./LiveSessions.css";

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function LiveSessionsTab({ batchId }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingSession, setEditingSession] = useState(null);
  const [attendanceSession, setAttendanceSession] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await liveSessionService.listByBatch(batchId);
      setSessions(list);
    } catch (err) {
      setError(err.message ?? "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [batchId]);

  async function cancel(session) {
    if (
      !confirm(`Cancel "${session.title}"? Students will see it as cancelled.`)
    )
      return;
    setError(null);
    setSuccess(null);
    try {
      await liveSessionService.cancel(session.id);
      setSuccess("Session cancelled.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="ls-tab">
      <div className="ls-tab-header">
        <h2 className="ls-tab-title">Live sessions ({sessions.length})</h2>
        <button
          type="button"
          className="ls-btn ls-btn--primary"
          onClick={() => {
            setEditingSession(null);
            setShowForm(true);
          }}
        >
          + New session
        </button>
      </div>

      {error && <div className="ls-alert ls-alert--error">{error}</div>}
      {success && <div className="ls-alert ls-alert--success">{success}</div>}

      {loading ? (
        <div className="ls-empty">Loading sessions…</div>
      ) : sessions.length === 0 ? (
        <div className="ls-empty">
          No live sessions scheduled yet. Click <strong>+ New session</strong>{" "}
          to add one.
        </div>
      ) : (
        <div className="ls-session-list">
          {sessions.map((s) => (
            <div key={s.id} className="ls-session-card">
              <div className="ls-session-main">
                <h3 className="ls-session-title">{s.title}</h3>
                <div className="ls-session-time">
                  {formatDateTime(s.starts_at)} → {formatDateTime(s.ends_at)}
                </div>
                {s.description && (
                  <div className="ls-session-time" style={{ marginTop: 4 }}>
                    {s.description}
                  </div>
                )}
                <div className="ls-session-meta">
                  <span className={`ls-badge ls-badge--${s.status}`}>
                    {s.status}
                  </span>
                  {s.meeting_url && (
                    <a
                      href={s.meeting_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Join link →
                    </a>
                  )}
                  {s.status !== "cancelled" && (
                    <span>
                      {s.present_count} present / {s.total_marked} marked
                    </span>
                  )}
                </div>
              </div>

              <div className="ls-session-actions">
                {s.status === "scheduled" && (
                  <>
                    <button
                      type="button"
                      className="ls-btn"
                      onClick={() => {
                        setEditingSession(s);
                        setShowForm(true);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className="ls-btn ls-btn--danger"
                      onClick={() => cancel(s)}
                    >
                      Cancel
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="ls-btn ls-btn--primary"
                  onClick={() => setAttendanceSession(s)}
                  disabled={s.status === "cancelled"}
                >
                  Attendance
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <SessionFormModal
          batchId={batchId}
          session={editingSession}
          onClose={() => {
            setShowForm(false);
            setEditingSession(null);
          }}
          onSaved={() => {
            setShowForm(false);
            setEditingSession(null);
            setSuccess(
              editingSession ? "Session updated." : "Session created.",
            );
            load();
          }}
        />
      )}

      {attendanceSession && (
        <AttendanceModal
          session={attendanceSession}
          onClose={() => setAttendanceSession(null)}
        />
      )}
    </div>
  );
}
