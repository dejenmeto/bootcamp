import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { progressionService } from "../../services/progression.service.js";
import "./Progress.css";

const STATUS_LABELS = {
  locked: "Locked",
  in_progress: "In progress",
  pending_review: "Awaiting review",
  completed: "Completed",
  failed: "Failed",
};

export default function StudentProgress() {
  const { batchId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const result = await progressionService.myProgress(batchId);
        setData(result);
      } catch (err) {
        setError(err.message ?? "Failed to load progress");
      } finally {
        setLoading(false);
      }
    })();
  }, [batchId]);

  if (loading) {
    return (
      <div className="sp-page">
        <div className="sp-container">
          <div className="sp-empty">Loading your progress…</div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="sp-page">
        <div className="sp-container">
          <Link to={`/learning/${batchId}`} className="sp-back">
            ← Back to curriculum
          </Link>
          <div className="sp-empty">{error ?? "No progress data"}</div>
        </div>
      </div>
    );
  }

  const { phases, completedPhases, totalPhases } = data;
  const currentPhase = phases.find((p) => p.status === "in_progress");
  const percent =
    totalPhases === 0 ? 0 : Math.round((completedPhases / totalPhases) * 100);

  return (
    <div className="sp-page">
      <div className="sp-container">
        <Link to={`/learning/${batchId}`} className="sp-back">
          ← Back to curriculum
        </Link>

        <header className="sp-header">
          <h1 className="sp-title">My progress</h1>
          <p className="sp-subtitle">
            Track your phase completion. Later phases unlock as you complete
            earlier ones.
          </p>
        </header>

        <div className="sp-summary">
          <div className="sp-summary-card">
            <div className="sp-summary-label">Phases completed</div>
            <div className="sp-summary-value">
              {completedPhases}
              <small> / {totalPhases}</small>
            </div>
          </div>
          <div className="sp-summary-card">
            <div className="sp-summary-label">Overall</div>
            <div className="sp-summary-value">
              {percent}
              <small>%</small>
            </div>
          </div>
          <div className="sp-summary-card">
            <div className="sp-summary-label">Current phase</div>
            <div style={{ fontSize: 14, fontWeight: 500, marginTop: 4 }}>
              {currentPhase
                ? currentPhase.title
                : completedPhases === totalPhases
                  ? "🎉 All done"
                  : "—"}
            </div>
          </div>
        </div>

        <div className="sp-phases">
          {phases.map((phase) => {
            const isLocked = phase.status === "locked";
            const isCompleted = phase.status === "completed";

            return (
              <div
                key={phase.phaseId}
                className={`sp-phase sp-phase--${phase.status}`}
              >
                <div className="sp-phase-header">
                  <div className="sp-phase-top">
                    <div>
                      <h2 className="sp-phase-title">
                        {phase.sequenceNumber}. {phase.title}
                      </h2>
                      {phase.description && (
                        <div className="sp-phase-meta">{phase.description}</div>
                      )}
                    </div>
                    <span
                      className={`sp-phase-status sp-phase-status--${phase.status}`}
                    >
                      {STATUS_LABELS[phase.status] ?? phase.status}
                    </span>
                  </div>

                  {!isLocked && (
                    <div className="sp-phase-progress">
                      <div className="sp-phase-progress-bar">
                        <div
                          className={`sp-phase-progress-fill${
                            isCompleted
                              ? " sp-phase-progress-fill--completed"
                              : ""
                          }`}
                          style={{ width: `${phase.completionPercent}%` }}
                        />
                      </div>
                      <span className="sp-phase-progress-label">
                        {phase.completionPercent}%
                      </span>
                    </div>
                  )}

                  {!isLocked && phase.unmet?.length > 0 && (
                    <div className="sp-phase-unmet">
                      <div className="sp-phase-unmet-title">
                        {phase.status === "failed"
                          ? "This phase is marked as failed"
                          : "To complete this phase:"}
                      </div>
                      <ul className="sp-phase-unmet-list">
                        {phase.unmet.map((u, i) => (
                          <li key={i}>{u}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {isLocked && (
                    <div className="sp-phase-meta">
                      Complete the previous phase to unlock.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
