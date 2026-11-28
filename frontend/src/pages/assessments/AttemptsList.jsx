import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { assessmentService } from "../../services/assessment.service.js";
import "../programs/ProgramModal.css";
import "./Assessments.css";

export default function AttemptsList() {
  const { assessmentId } = useParams();
  const [attempts, setAttempts] = useState([]);
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [a, list] = await Promise.all([
          assessmentService.getById(assessmentId),
          assessmentService.listAttempts(assessmentId),
        ]);
        setAssessment(a);
        setAttempts(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [assessmentId]);

  const pending = attempts.filter((a) => a.status === "submitted").length;

  return (
    <div className="al-page">
      <div className="al-container">
        <Link to={`/assessments/${assessmentId}/edit`} className="sa-back">
          ← Back to assessment
        </Link>

        <header className="al-header">
          <h1 className="al-title">
            Attempts{assessment ? ` — ${assessment.title}` : ""}
          </h1>
          <p className="al-subtitle">
            {attempts.length} total · {pending} awaiting grading · Pass mark:{" "}
            {assessment?.pass_mark ?? "—"}
          </p>
        </header>

        {error && <div className="ae-alert ae-alert--error">{error}</div>}

        {loading ? (
          <div className="sa-empty">Loading attempts…</div>
        ) : attempts.length === 0 ? (
          <div className="sa-empty">No attempts yet.</div>
        ) : (
          <table className="al-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Attempt</th>
                <th>Started</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Score</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {attempts.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 500 }}>
                      {a.first_name} {a.last_name}
                    </div>
                    <div
                      style={{ fontSize: 12, color: "var(--color-text-muted)" }}
                    >
                      {a.email}
                    </div>
                  </td>
                  <td>#{a.attempt_number}</td>
                  <td style={{ fontSize: 12 }}>
                    {new Date(a.started_at).toLocaleDateString()}
                  </td>
                  <td style={{ fontSize: 12 }}>
                    {a.submitted_at
                      ? new Date(a.submitted_at).toLocaleDateString()
                      : "—"}
                  </td>
                  <td>
                    <span
                      className={`sa-badge ${
                        a.status === "graded"
                          ? a.passed
                            ? "sa-badge--success"
                            : "sa-badge--danger"
                          : a.status === "submitted"
                            ? "sa-badge--warning"
                            : "sa-badge--info"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600 }}>
                    {a.score !== null
                      ? `${Math.round(a.score)} / ${assessment?.total_marks ?? "?"}`
                      : "—"}
                  </td>
                  <td>
                    <Link
                      to={`/assessments/${assessmentId}/attempts/${a.id}`}
                      className="ae-btn"
                      style={{
                        textDecoration: "none",
                        display: "inline-block",
                        fontSize: 12,
                      }}
                    >
                      {a.status === "graded" ? "View" : "Grade"}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
