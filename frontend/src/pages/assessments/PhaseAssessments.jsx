import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { assessmentService } from "../../services/assessment.service.js";
import AssessmentCreateModal from "./AssessmentCreateModal.jsx";
import "./Assessments.css";

const TYPE_LABELS = {
  exam: "Exam",
  quiz: "Quiz",
  assignment: "Assignment",
  practical: "Practical",
  project: "Project",
};

export default function PhaseAssessments({ phaseId, locked }) {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setAssessments(await assessmentService.listForPhase(phaseId));
    } catch {
      setAssessments([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [phaseId]);

  return (
    <div className="pa-list">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 4,
        }}
      >
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            textTransform: "uppercase",
            color: "var(--color-text-muted)",
            letterSpacing: 0.3,
          }}
        >
          Assessments ({assessments.length})
        </div>
        {!locked && (
          <button
            type="button"
            className="ae-btn"
            style={{ fontSize: 11, padding: "3px 8px" }}
            onClick={() => setShowCreate(true)}
          >
            + New
          </button>
        )}
      </div>

      {loading ? (
        <div className="pa-item-meta">Loading…</div>
      ) : assessments.length === 0 ? (
        <div className="pa-item-meta">No assessments for this phase yet.</div>
      ) : (
        assessments.map((a) => (
          <div key={a.id} className="pa-item">
            <div className="pa-item-info">
              <div className="pa-item-title">{a.title}</div>
              <div className="pa-item-meta">
                {TYPE_LABELS[a.assessment_type] ?? a.assessment_type} ·{" "}
                {a.question_count} questions · {a.status}
              </div>
            </div>
            <div className="pa-item-actions">
              <Link
                to={`/assessments/${a.id}/edit`}
                className="ae-btn"
                style={{ textDecoration: "none", display: "inline-block" }}
              >
                Open
              </Link>
            </div>
          </div>
        ))
      )}

      {showCreate && (
        <AssessmentCreateModal
          phaseId={phaseId}
          onClose={() => setShowCreate(false)}
          onCreated={() => {
            setShowCreate(false);
            load();
          }}
        />
      )}
    </div>
  );
}
