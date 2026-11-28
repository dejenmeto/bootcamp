import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { assessmentService } from "../../services/assessment.service.js";
import "./Assessments.css";

const TYPE_LABELS = {
  exam: "Exam",
  quiz: "Quiz",
  assignment: "Assignment",
  practical: "Practical",
  project: "Project",
};

const STATUS_OPTIONS = ["", "draft", "published", "closed", "archived"];

export default function AssessmentsList() {
  const navigate = useNavigate();
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await assessmentService.listAll({
          status: statusFilter || undefined,
        });
        setAssessments(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [statusFilter]);

  return (
    <div className="ae-page">
      <div className="ae-container">
        <header className="ae-header" style={{ marginBottom: 24 }}>
          <div>
            <h1 className="ae-title">Assessments</h1>
            <p className="ae-subtitle">
              All quizzes, exams, and assignments across your programs.
            </p>
          </div>
        </header>

        {error && <div className="ae-alert ae-alert--error">{error}</div>}

        {/* Filters */}
        <div className="fin-filters" style={{ marginBottom: 24 }}>
          <div className="fin-filter-group">
            <label className="fin-filter-label">Status</label>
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

        {/* Table */}
        {loading ? (
          <div className="ae-empty">Loading assessments…</div>
        ) : assessments.length === 0 ? (
          <div className="ae-empty">
            No assessments found. Create one from the Curriculum page.
          </div>
        ) : (
          <div className="fin-table-wrap">
            <table className="fin-table fin-table-clickable">
              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Program</th>
                  <th>Phase</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th className="num">Marks</th>
                  <th className="num">Attempts</th>
                </tr>
              </thead>
              <tbody>
                {assessments.map((a) => (
                  <tr
                    key={a.id}
                    onClick={() => navigate(`/assessments/${a.id}/attempts`)}
                  >
                    <td>
                      <div style={{ fontWeight: 500 }}>{a.title}</div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        Pass mark: {a.pass_mark}
                      </div>
                    </td>
                    <td style={{ fontSize: 12 }}>{a.program_name}</td>
                    <td style={{ fontSize: 12 }}>
                      Phase {a.phase_number}: {a.phase_title}
                    </td>
                    <td style={{ fontSize: 12, textTransform: "capitalize" }}>
                      {TYPE_LABELS[a.assessment_type] ?? a.assessment_type}
                    </td>
                    <td>
                      <span className={`ae-badge ae-badge--${a.status}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {a.total_marks}
                    </td>
                    <td className="num">{a.attempt_count}</td>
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
