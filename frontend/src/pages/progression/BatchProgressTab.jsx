import { useEffect, useState } from "react";
import { progressionService } from "../../services/progression.service.js";
import ManualUnlockModal from "./ManualUnlockModal.jsx";
import StudentEventsDrawer from "./StudentEventsDrawer.jsx";
import "./Progress.css";

const STATUS_ORDER = [
  "locked",
  "in_progress",
  "pending_review",
  "completed",
  "failed",
];

export default function BatchProgressTab({ batchId }) {
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [unlockTarget, setUnlockTarget] = useState(null);
  const [eventsTarget, setEventsTarget] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await progressionService.batchOverview(batchId);
      setOverview(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [batchId]);

  // Pivot: [{ userId, name, email, phases: [{ phaseId, title, seq, status, percent }] }]
  const students = new Map();
  const phasesMap = new Map();

  for (const row of overview) {
    if (!students.has(row.user_id)) {
      students.set(row.user_id, {
        userId: row.user_id,
        name:
          `${row.first_name ?? ""} ${row.last_name ?? ""}`.trim() || row.email,
        email: row.email,
        phases: [],
      });
    }
    if (row.phase_id) {
      phasesMap.set(row.phase_id, true);
      students.get(row.user_id).phases.push({
        phaseId: row.phase_id,
        status: row.phase_status ?? "locked",
        percent: Number(row.completion_percent ?? 0),
      });
    }
  }

  const phaseIds = [...phasesMap.keys()];
  const studentList = [...students.values()];

  // If no phase rows at all, show empty
  if (!loading && phaseIds.length === 0) {
    return (
      <div className="bp-tab">
        <div className="sp-empty">
          No phase progression records yet. Students unlock phases as they
          complete lessons and assessments.
        </div>
      </div>
    );
  }

  return (
    <div className="bp-tab">
      <div className="bp-tab-header">
        <h2 className="bp-tab-title">Progress overview</h2>
        <div className="bp-legend">
          {STATUS_ORDER.map((s) => (
            <div key={s} className="bp-legend-item">
              <span className={`bp-legend-dot bp-legend-dot--${s}`} />
              {s.replace("_", " ")}
            </div>
          ))}
        </div>
      </div>

      {error && <div className="ae-alert ae-alert--error">{error}</div>}

      {loading ? (
        <div className="sp-empty">Loading progress…</div>
      ) : (
        <div className="bp-table-wrap">
          <table className="bp-table">
            <thead>
              <tr>
                <th>Student</th>
                {studentList[0]?.phases.map((_, i) => (
                  <th key={i}>Phase {i + 1}</th>
                ))}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {studentList.map((s) => (
                <tr key={s.userId}>
                  <td>
                    <div className="bp-student-name">{s.name}</div>
                    <div className="bp-student-email">{s.email}</div>
                  </td>
                  {s.phases.map((p) => (
                    <td
                      key={p.phaseId}
                      style={{
                        cursor: p.status === "locked" ? "pointer" : "default",
                      }}
                      onClick={() => {
                        if (p.status === "locked") {
                          // find the phase detail to pass into the modal
                          setUnlockTarget({
                            userId: s.userId,
                            phase: {
                              phaseId: p.phaseId,
                              title: `Phase`,
                              sequenceNumber: s.phases.indexOf(p) + 1,
                            },
                          });
                        }
                      }}
                      title={
                        p.status === "locked" ? "Click to manually unlock" : ""
                      }
                    >
                      <span
                        className={`bp-cell-status bp-cell-status--${p.status}`}
                      >
                        {p.status === "completed" ? "✓" : ""}
                        {p.status === "in_progress" ? `${p.percent}%` : ""}
                        {p.status === "locked" ? "🔒" : ""}
                        {p.status === "pending_review" ? "!" : ""}
                        {p.status === "failed" ? "✕" : ""}
                      </span>
                    </td>
                  ))}
                  <td>
                    <button
                      type="button"
                      className="ae-btn"
                      style={{ fontSize: 11, padding: "3px 8px" }}
                      onClick={() =>
                        setEventsTarget({ userId: s.userId, name: s.name })
                      }
                    >
                      Events
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {unlockTarget && (
        <ManualUnlockModal
          batchId={batchId}
          userId={unlockTarget.userId}
          phase={unlockTarget.phase}
          onClose={() => setUnlockTarget(null)}
          onSaved={() => {
            setUnlockTarget(null);
            load();
          }}
        />
      )}

      {eventsTarget && (
        <StudentEventsDrawer
          batchId={batchId}
          userId={eventsTarget.userId}
          studentName={eventsTarget.name}
          onClose={() => setEventsTarget(null)}
        />
      )}
    </div>
  );
}
