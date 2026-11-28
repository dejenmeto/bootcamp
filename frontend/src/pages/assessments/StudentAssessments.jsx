import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { studentAssessmentService } from "../../services/assessment.service.js";
import "./Assessments.css";

const TYPE_LABELS = {
  exam: "Exam",
  quiz: "Quiz",
  assignment: "Assignment",
  practical: "Practical",
  project: "Project",
};

export default function StudentAssessments() {
  const { batchId } = useParams();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await studentAssessmentService.listMine(batchId);
        setItems(list);
      } catch (err) {
        setError(err.message ?? "Failed to load assessments");
      } finally {
        setLoading(false);
      }
    })();
  }, [batchId]);

  function getStatusBadge(item) {
    const now = new Date();
    if (item.due_at && new Date(item.due_at) < now) {
      return <span className="sa-badge sa-badge--danger">Overdue</span>;
    }
    if (item.available_from && new Date(item.available_from) > now) {
      return (
        <span className="sa-badge sa-badge--info">
          Opens {new Date(item.available_from).toLocaleDateString()}
        </span>
      );
    }
    if (item.attempts_used > 0) {
      return (
        <span className="sa-badge sa-badge--warning">
          {item.attempts_used} attempt(s)
        </span>
      );
    }
    return <span className="sa-badge sa-badge--primary">Available</span>;
  }

  return (
    <div className="sa-page">
      <div className="sa-container">
        <Link to={`/learning/${batchId}`} className="sa-back">
          ← Back to curriculum
        </Link>

        <h1 className="sa-title">Assessments</h1>
        <p className="sa-subtitle">Quizzes and exams assigned to your batch.</p>

        {error && <div className="ae-alert ae-alert--error">{error}</div>}

        {loading ? (
          <div className="sa-empty">Loading assessments…</div>
        ) : items.length === 0 ? (
          <div className="sa-empty">No assessments assigned yet.</div>
        ) : (
          <div className="sa-grid">
            {items.map((item) => (
              <div key={item.id} className="sa-card">
                <div className="sa-card-body">
                  <h3 className="sa-card-title">{item.title}</h3>
                  <div className="sa-card-meta">
                    {TYPE_LABELS[item.assessment_type] ?? item.assessment_type}{" "}
                    · {item.total_marks} marks · Pass {item.pass_mark}
                    {item.duration_minutes
                      ? ` · ${item.duration_minutes} min`
                      : ""}
                    {item.max_attempts
                      ? ` · ${item.max_attempts} attempts max`
                      : " · Unlimited attempts"}
                  </div>
                  {item.due_at && (
                    <div className="sa-card-meta">
                      Due {new Date(item.due_at).toLocaleString()}
                    </div>
                  )}
                  <div className="sa-card-badges">{getStatusBadge(item)}</div>
                </div>
                <div>
                  <button
                    type="button"
                    className="ae-btn ae-btn--primary"
                    onClick={() =>
                      navigate(`/learning/${batchId}/assessments/${item.id}`)
                    }
                  >
                    {item.attempts_used > 0 ? "View / Retake" : "Start"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
