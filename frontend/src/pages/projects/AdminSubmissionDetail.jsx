import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { projectService } from "../../services/project.service.js";
import "../programs/ProgramModal.css";
import "./Projects.css";

const STATUS_LABELS = {
  submitted: "Submitted",
  under_review: "Under review",
  revision_requested: "Revision requested",
  accepted: "Accepted",
  rejected: "Rejected",
};

export default function AdminSubmissionDetail() {
  const { id: projectId, submissionId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    decision: "accepted",
    score: "",
    strengths: "",
    improvement_areas: "",
    feedback: "",
    revision_instructions: "",
    revision_due_at: "",
  });
  const [submitting, setSubmitting] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const d = await projectService.getSubmission(projectId, submissionId);
      setData(d);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [projectId, submissionId]);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submitReview(e) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (
        form.decision === "revision_requested" &&
        !form.revision_instructions.trim()
      ) {
        throw new Error(
          "Revision instructions are required when requesting revision",
        );
      }
      await projectService.reviewSubmission(projectId, submissionId, {
        decision: form.decision,
        score: form.score === "" ? null : Number(form.score),
        strengths: form.strengths.trim() || null,
        improvement_areas: form.improvement_areas.trim() || null,
        feedback: form.feedback.trim() || null,
        revision_instructions: form.revision_instructions.trim() || null,
        revision_due_at: form.revision_due_at || null,
      });
      setSuccess("Review submitted.");
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <div className="pr-empty">Loading submission…</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <Link to={`/projects/${projectId}`} className="pr-back">
            ← Project
          </Link>
          <div className="pr-alert pr-alert--error">
            {error ?? "Submission not found"}
          </div>
        </div>
      </div>
    );
  }

  const { submission, project, reviews } = data;

  return (
    <div className="pr-page">
      <div className="pr-container">
        <Link to={`/projects/${projectId}`} className="pr-back">
          ← Project
        </Link>

        <div className="pr-detail">
          <h1 className="pr-detail-title">
            {submission.first_name} {submission.last_name}
          </h1>
          <div className="pr-detail-meta">
            <span>{submission.student_email}</span>
            <span>Attempt #{submission.submission_number}</span>
            <span>
              Submitted {new Date(submission.submitted_at).toLocaleString()}
            </span>
            <span className={`pr-status pr-status--${submission.status}`}>
              {STATUS_LABELS[submission.status]}
            </span>
          </div>

          {submission.description && (
            <div style={{ marginBottom: 16 }}>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--color-text-muted)",
                  marginBottom: 4,
                }}
              >
                Student description
              </div>
              <div className="pr-detail-content">{submission.description}</div>
            </div>
          )}

          <div className="pr-sub-links">
            {submission.repository_url && (
              <a
                href={submission.repository_url}
                target="_blank"
                rel="noopener noreferrer"
                className="pr-sub-link"
              >
                📦 Repository ↗
              </a>
            )}
            {submission.deployment_url && (
              <a
                href={submission.deployment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="pr-sub-link"
              >
                🚀 Live demo ↗
              </a>
            )}
          </div>

          {submission.technologies?.length > 0 && (
            <div
              style={{
                fontSize: 13,
                color: "var(--color-text-muted)",
                marginTop: 8,
              }}
            >
              <strong>Technologies:</strong>{" "}
              {submission.technologies.join(", ")}
            </div>
          )}
        </div>

        {error && <div className="pr-alert pr-alert--error">{error}</div>}
        {success && <div className="pr-alert pr-alert--success">{success}</div>}

        {/* Previous reviews */}
        {reviews?.length > 0 && (
          <div className="pr-detail-section">
            <h2 className="pr-detail-section-title">Previous reviews</h2>
            {reviews.map((r) => (
              <div key={r.id} className="pr-sub-card">
                <div
                  style={{
                    fontSize: 12,
                    color: "var(--color-text-muted)",
                    marginBottom: 4,
                  }}
                >
                  {new Date(r.reviewed_at).toLocaleString()} · {r.decision}
                  {r.score !== null && ` · Score: ${r.score}`}
                </div>
                {r.strengths && (
                  <div>
                    <strong>Strengths:</strong> {r.strengths}
                  </div>
                )}
                {r.improvement_areas && (
                  <div>
                    <strong>Improvements:</strong> {r.improvement_areas}
                  </div>
                )}
                {r.feedback && (
                  <div style={{ marginTop: 4, fontStyle: "italic" }}>
                    "{r.feedback}"
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Review form */}
        {["submitted", "under_review", "revision_requested"].includes(
          submission.status,
        ) && (
          <div className="pr-detail-section">
            <h2 className="pr-detail-section-title">Submit review</h2>

            <form onSubmit={submitReview}>
              <div className="pr-form-row">
                <div className="pr-form-field">
                  <label className="form-label">Decision *</label>
                  <select
                    className="form-input"
                    value={form.decision}
                    onChange={(e) => setField("decision", e.target.value)}
                    disabled={submitting}
                  >
                    <option value="accepted">Accept</option>
                    <option value="revision_requested">Request revision</option>
                    <option value="rejected">Reject</option>
                  </select>
                </div>
                <div className="pr-form-field">
                  <label className="form-label">Score</label>
                  <input
                    className="form-input"
                    type="number"
                    min="0"
                    value={form.score}
                    onChange={(e) => setField("score", e.target.value)}
                    placeholder="Optional"
                    disabled={submitting}
                  />
                </div>
              </div>

              <div className="pr-form-field">
                <label className="form-label">Strengths</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={form.strengths}
                  onChange={(e) => setField("strengths", e.target.value)}
                  placeholder="What did the student do well?"
                  disabled={submitting}
                />
              </div>

              <div className="pr-form-field">
                <label className="form-label">Areas to improve</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={form.improvement_areas}
                  onChange={(e) =>
                    setField("improvement_areas", e.target.value)
                  }
                  disabled={submitting}
                />
              </div>

              <div className="pr-form-field">
                <label className="form-label">Overall feedback</label>
                <textarea
                  className="form-input"
                  rows={2}
                  value={form.feedback}
                  onChange={(e) => setField("feedback", e.target.value)}
                  disabled={submitting}
                />
              </div>

              {form.decision === "revision_requested" && (
                <>
                  <div className="pr-form-field">
                    <label className="form-label">
                      Revision instructions *
                    </label>
                    <textarea
                      className="form-input"
                      rows={3}
                      value={form.revision_instructions}
                      onChange={(e) =>
                        setField("revision_instructions", e.target.value)
                      }
                      placeholder="What specifically needs to be fixed?"
                      required
                      disabled={submitting}
                    />
                  </div>
                  <div className="pr-form-field">
                    <label className="form-label">Revision due date</label>
                    <input
                      type="date"
                      className="form-input"
                      value={form.revision_due_at}
                      onChange={(e) =>
                        setField("revision_due_at", e.target.value)
                      }
                      disabled={submitting}
                    />
                  </div>
                </>
              )}

              <button
                type="submit"
                className="pr-btn pr-btn--primary"
                disabled={submitting}
              >
                {submitting ? "Submitting…" : "Submit review"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
