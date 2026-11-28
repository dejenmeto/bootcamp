import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { projectService } from "../../services/project.service.js";
import "../programs/ProgramModal.css";
import "./Projects.css";

const STATUS_LABELS = {
  not_submitted: "Not submitted",
  submitted: "Submitted",
  under_review: "Under review",
  revision_requested: "Revision requested",
  accepted: "Accepted",
  rejected: "Rejected",
};

export default function StudentProjectDetail() {
  const { batchId, projectId } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    repository_url: "",
    deployment_url: "",
    description: "",
    technologies: "",
  });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const [p, subs] = await Promise.all([
        projectService.getById(projectId),
        projectService.listMySubmissions(batchId, projectId),
      ]);
      setProject(p);
      setSubmissions(subs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [batchId, projectId]);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      if (!form.repository_url && !form.deployment_url) {
        throw new Error("Provide at least a repository URL or deployment URL");
      }

      const technologies = form.technologies
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      await projectService.submit(batchId, projectId, {
        repository_url: form.repository_url.trim() || null,
        deployment_url: form.deployment_url.trim() || null,
        description: form.description.trim() || null,
        technologies,
      });

      setSuccess("Project submitted!");
      setShowForm(false);
      setForm({
        repository_url: "",
        deployment_url: "",
        description: "",
        technologies: "",
      });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <div className="pr-empty">Loading project…</div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <Link to={`/learning/${batchId}/projects`} className="pr-back">
            ← Projects
          </Link>
          <div className="pr-alert pr-alert--error">
            {error ?? "Project not found"}
          </div>
        </div>
      </div>
    );
  }

  const latest = submissions[0];
  const latestStatus = latest?.status ?? "not_submitted";
  const canSubmit =
    !latest || ["revision_requested", "rejected"].includes(latest.status);
  const isUnderReview =
    latest?.status === "submitted" || latest?.status === "under_review";
  const isAccepted = latest?.status === "accepted";

  return (
    <div className="pr-page">
      <div className="pr-container">
        <Link to={`/learning/${batchId}/projects`} className="pr-back">
          ← Projects
        </Link>

        <div className="pr-detail">
          <div className="pr-card-header">
            <h1 className="pr-detail-title">{project.title}</h1>
            <span className={`pr-status pr-status--${latestStatus}`}>
              {STATUS_LABELS[latestStatus] ?? latestStatus}
            </span>
          </div>

          <div className="pr-detail-meta">
            <span>
              {project.project_type === "group" ? "👥 Group" : "👤 Individual"}
            </span>
            {project.max_score && <span>Max {project.max_score} points</span>}
          </div>

          {project.description && (
            <div style={{ marginTop: 16 }}>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: "uppercase",
                  color: "var(--color-text-muted)",
                  marginBottom: 4,
                }}
              >
                Description
              </div>
              <div className="pr-detail-content">{project.description}</div>
            </div>
          )}

          {project.instructions && (
            <div className="pr-detail-section">
              <h2 className="pr-detail-section-title">Instructions</h2>
              <div className="pr-detail-content">{project.instructions}</div>
            </div>
          )}

          {project.milestones?.length > 0 && (
            <div className="pr-detail-section">
              <h2 className="pr-detail-section-title">Milestones</h2>
              {project.milestones.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: "8px 0",
                    borderBottom: "1px solid var(--color-border)",
                    fontSize: 13,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8,
                      flexWrap: "wrap",
                    }}
                  >
                    <div>
                      <strong>
                        {m.sequence_number}. {m.title}
                      </strong>
                      {!m.is_required && (
                        <span
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-subtle)",
                            marginLeft: 6,
                          }}
                        >
                          (optional)
                        </span>
                      )}
                      {m.description && (
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--color-text-muted)",
                            marginTop: 2,
                          }}
                        >
                          {m.description}
                        </div>
                      )}
                    </div>
                    {m.due_at && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        Due {new Date(m.due_at).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {error && <div className="pr-alert pr-alert--error">{error}</div>}
        {success && <div className="pr-alert pr-alert--success">{success}</div>}

        {isUnderReview && (
          <div className="pr-alert pr-alert--info">
            Your submission is under review. Your instructor will get back to
            you soon.
          </div>
        )}

        {isAccepted && (
          <div className="pr-alert pr-alert--success">
            ✓ Project accepted! Congratulations on completing this milestone.
          </div>
        )}

        {latest?.status === "revision_requested" && (
          <div className="pr-alert pr-alert--warning">
            Your instructor requested revisions. See feedback below and
            resubmit.
          </div>
        )}

        {canSubmit && (
          <div style={{ marginBottom: 24 }}>
            <button
              className="pr-btn pr-btn--primary"
              onClick={() => {
                setShowForm(true);
                setError(null);
                setSuccess(null);
              }}
            >
              {latest ? "Resubmit project" : "Submit project"}
            </button>
          </div>
        )}

        {/* Submission history */}
        {submissions.length > 0 && (
          <>
            <h2 className="pr-detail-section-title">Submission history</h2>
            {submissions.map((s) => (
              <div key={s.id} className="pr-sub-card">
                <div className="pr-sub-header">
                  <div>
                    <h3 className="pr-sub-title">
                      Submission #{s.submission_number}
                    </h3>
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--color-text-muted)",
                        marginTop: 2,
                      }}
                    >
                      {new Date(s.submitted_at).toLocaleString()}
                    </div>
                  </div>
                  <span className={`pr-status pr-status--${s.status}`}>
                    {STATUS_LABELS[s.status] ?? s.status}
                  </span>
                </div>

                {s.description && (
                  <div
                    style={{
                      fontSize: 13,
                      marginBottom: 8,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {s.description}
                  </div>
                )}

                <div className="pr-sub-links">
                  {s.repository_url && (
                    <a
                      href={s.repository_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pr-sub-link"
                    >
                      📦 Repository ↗
                    </a>
                  )}
                  {s.deployment_url && (
                    <a
                      href={s.deployment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="pr-sub-link"
                    >
                      🚀 Live demo ↗
                    </a>
                  )}
                </div>

                {s.technologies?.length > 0 && (
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--color-text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    <strong>Technologies:</strong> {s.technologies.join(", ")}
                  </div>
                )}

                {/* Reviews */}
                {s.reviews?.length > 0 && (
                  <div className="pr-review">
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        color: "var(--color-text-muted)",
                        marginBottom: 8,
                      }}
                    >
                      Instructor review
                    </div>
                    {s.reviews.map((r) => (
                      <div key={r.id} className="pr-review-field">
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {new Date(r.reviewed_at).toLocaleString()}
                          {r.score !== null &&
                            r.score !== undefined &&
                            ` · Score: ${r.score}`}
                        </div>
                        {r.strengths && (
                          <div style={{ marginTop: 4 }}>
                            <strong>Strengths:</strong> {r.strengths}
                          </div>
                        )}
                        {r.improvement_areas && (
                          <div style={{ marginTop: 4 }}>
                            <strong>To improve:</strong> {r.improvement_areas}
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

                {/* Revision requests */}
                {s.revision_requests?.length > 0 && (
                  <div>
                    {s.revision_requests.map((rr) => (
                      <div key={rr.id} className="pr-revision">
                        <strong>Revision requested:</strong> {rr.instructions}
                        {rr.due_at && (
                          <div style={{ marginTop: 4, fontSize: 12 }}>
                            Due by {new Date(rr.due_at).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
      </div>

      {showForm && (
        <div className="pmodal-backdrop" onClick={() => setShowForm(false)}>
          <div
            className="pmodal-card"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pmodal-header">
              <h2 className="pmodal-title">Submit project</h2>
              <button
                className="pmodal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={submit}>
              <div className="pmodal-body">
                <div className="pr-form-field">
                  <label className="form-label">Repository URL</label>
                  <input
                    className="form-input"
                    type="url"
                    value={form.repository_url}
                    onChange={(e) => setField("repository_url", e.target.value)}
                    placeholder="https://github.com/yourname/project"
                    disabled={saving}
                  />
                  <div className="pr-hint">
                    GitHub, GitLab, or Bitbucket link
                  </div>
                </div>

                <div className="pr-form-field">
                  <label className="form-label">Deployment URL</label>
                  <input
                    className="form-input"
                    type="url"
                    value={form.deployment_url}
                    onChange={(e) => setField("deployment_url", e.target.value)}
                    placeholder="https://your-project.vercel.app"
                    disabled={saving}
                  />
                  <div className="pr-hint">
                    Live demo URL (optional but recommended)
                  </div>
                </div>

                <div className="pr-form-field">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.description}
                    onChange={(e) => setField("description", e.target.value)}
                    placeholder="Briefly describe what you built and how it works"
                    disabled={saving}
                  />
                </div>

                <div className="pr-form-field">
                  <label className="form-label">Technologies used</label>
                  <input
                    className="form-input"
                    value={form.technologies}
                    onChange={(e) => setField("technologies", e.target.value)}
                    placeholder="React, Node.js, PostgreSQL, Tailwind"
                    disabled={saving}
                  />
                  <div className="pr-hint">Comma-separated list</div>
                </div>
              </div>
              <div className="pmodal-footer">
                <button
                  type="button"
                  className="pmodal-btn"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pmodal-btn pmodal-btn--primary"
                  disabled={saving}
                >
                  {saving ? "Submitting…" : "Submit project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
