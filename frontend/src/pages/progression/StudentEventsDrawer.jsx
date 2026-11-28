import { useEffect, useState } from "react";
import { progressionService } from "../../services/progression.service.js";
import "../programs/ProgramModal.css";
import "./Progress.css";

const EVENT_LABELS = {
  auto_unlocked: "Auto unlocked",
  auto_completed: "Auto completed",
  manual_unlocked: "Manual unlock",
  manual_completed: "Manual completed",
  manual_failed: "Manual failed",
  blocked: "Blocked",
  reset: "Reset",
};

export default function StudentEventsDrawer({
  batchId,
  userId,
  studentName,
  onClose,
}) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await progressionService.studentEvents(batchId, userId);
        setEvents(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [batchId, userId]);

  return (
    <div className="pdrawer-backdrop" onClick={onClose}>
      <div className="pdrawer" onClick={(e) => e.stopPropagation()}>
        <div className="pdrawer-header">
          <h2 className="pmodal-title">Progression events — {studentName}</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="pdrawer-body">
          {error && <div className="pmodal-error">{error}</div>}
          {loading ? (
            <div className="sp-empty">Loading events…</div>
          ) : events.length === 0 ? (
            <div className="sp-empty">No progression events recorded yet.</div>
          ) : (
            <div>
              {events.map((e) => (
                <div key={e.id} className="ee-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    <span
                      className={`ee-event-type ee-event-type--${e.event_type}`}
                    >
                      {EVENT_LABELS[e.event_type] ?? e.event_type}
                    </span>
                    <span className="ee-phase">
                      {e.phase_sequence}. {e.phase_title}
                    </span>
                    <span className="ee-time" style={{ marginLeft: "auto" }}>
                      {new Date(e.created_at).toLocaleString()}
                    </span>
                  </div>
                  {e.reason && <div className="ee-reason">{e.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
