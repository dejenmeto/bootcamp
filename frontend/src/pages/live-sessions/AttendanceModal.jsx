import { useEffect, useState } from "react";
import { liveSessionService } from "../../services/live-session.service.js";
import "../programs/ProgramModal.css";
import "./LiveSessions.css";

const STATUS_OPTIONS = [
  { value: "present", label: "Present" },
  { value: "absent", label: "Absent" },
  { value: "late", label: "Late" },
  { value: "excused", label: "Excused" },
  { value: "left_early", label: "Left early" },
];

export default function AttendanceModal({ session, onClose }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await liveSessionService.getAttendance(session.id);
        setEntries(list);
      } catch (err) {
        setError(err.message ?? "Failed to load attendance");
      } finally {
        setLoading(false);
      }
    })();
  }, [session.id]);

  function updateEntry(userId, field, value) {
    setEntries((list) =>
      list.map((e) => (e.user_id === userId ? { ...e, [field]: value } : e)),
    );
  }

  function markAll(status) {
    setEntries((list) =>
      list.map((e) => ({ ...e, attendance_status: status })),
    );
  }

  async function save() {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const payload = entries.map((e) => ({
        user_id: e.user_id,
        attendance_status: e.attendance_status,
        remarks: e.remarks || null,
      }));
      await liveSessionService.markAttendance(session.id, payload);
      setSuccess("Attendance saved.");
    } catch (err) {
      setError(err.message ?? "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div
        className="pmodal-card"
        style={{ maxWidth: 720 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pmodal-header">
          <h2 className="pmodal-title">Attendance — {session.title}</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="pmodal-body">
          {error && <div className="pmodal-error">{error}</div>}
          {success && (
            <div
              style={{
                background: "var(--color-success-soft)",
                color: "var(--color-success)",
                padding: 12,
                borderRadius: 6,
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              {success}
            </div>
          )}

          {loading ? (
            <div className="ls-empty">Loading students…</div>
          ) : entries.length === 0 ? (
            <div className="ls-empty">No students enrolled in this batch.</div>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  gap: 6,
                  marginBottom: 12,
                  flexWrap: "wrap",
                }}
              >
                <button
                  type="button"
                  className="ls-btn"
                  onClick={() => markAll("present")}
                  disabled={saving}
                >
                  Mark all present
                </button>
                <button
                  type="button"
                  className="ls-btn"
                  onClick={() => markAll("absent")}
                  disabled={saving}
                >
                  Mark all absent
                </button>
              </div>

              <div className="ls-attendance-list">
                {entries.map((e) => (
                  <div key={e.user_id} className="ls-attendance-row">
                    <div className="ls-attendance-name">
                      <div style={{ fontWeight: 500 }}>
                        {e.first_name} {e.last_name}
                      </div>
                      <div className="ls-attendance-email">{e.email}</div>
                    </div>
                    <select
                      className="ls-attendance-select"
                      value={e.attendance_status}
                      onChange={(ev) =>
                        updateEntry(
                          e.user_id,
                          "attendance_status",
                          ev.target.value,
                        )
                      }
                      disabled={saving}
                    >
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <input
                      className="ls-attendance-remarks"
                      placeholder="Remarks (optional)"
                      value={e.remarks ?? ""}
                      onChange={(ev) =>
                        updateEntry(e.user_id, "remarks", ev.target.value)
                      }
                      disabled={saving}
                    />
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="pmodal-footer">
          <button
            type="button"
            className="pmodal-btn"
            onClick={onClose}
            disabled={saving}
          >
            Close
          </button>
          <button
            type="button"
            className="pmodal-btn pmodal-btn--primary"
            onClick={save}
            disabled={saving || loading || entries.length === 0}
          >
            {saving ? "Saving…" : "Save attendance"}
          </button>
        </div>
      </div>
    </div>
  );
}
