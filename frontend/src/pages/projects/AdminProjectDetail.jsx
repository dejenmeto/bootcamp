import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { projectService } from "../../services/project.service.js";
import { batchService } from "../../services/batch.service.js";
import "../programs/ProgramModal.css";
import "./Projects.css";

const STATUS_LABELS = {
  draft: "Draft",
  published: "Published",
  closed: "Closed",
  archived: "Archived",
  submitted: "Submitted",
  under_review: "Under review",
  revision_requested: "Revision requested",
  accepted: "Accepted",
  rejected: "Rejected",
};

export default function AdminProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [showAssign, setShowAssign] = useState(false);
  const [assignBatchId, setAssignBatchId] = useState("");
  const [assignDueAt, setAssignDueAt] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [p, subs, batchList] = await Promise.all([
        projectService.getById(id),
        projectService.listSubmissions(id),
        batchService.list({ limit: 100 }),
      ]);
      setProject(p);
      setSubmissions(subs);
      setBatches(batchList.data ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function publish() {
    if (
      !confirm(
        "Publish this project? Students will see it when assigned to a batch.",
      )
    )
      return;
    try {
      await projectService.publish(id);
      setSuccess("Project published.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function closeProject() {
    if (!confirm("Close this project? No new submissions will be accepted."))
      return;
    try {
      await projectService.close(id);
      setSuccess("Project closed.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function assign() {
    if (!assignBatchId) return;
    try {
      await projectService.assignToBatch(id, {
        batch_id: assignBatchId,
        due_at: assignDueAt || null,
      });
      setSuccess("Project assigned to batch.");
      setShowAssign(false);
      setAssignBatchId("");
      setAssignDueAt("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <div className="pr-empty">Loading…</div>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="pr-page">
        <div className="pr-container">
          <Link to="/projects" className="pr-back">
            ← Projects
          </Link>
          <div className="pr-alert pr-alert--error">
            {error ?? "Project not found"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pr-page">
      <div className="pr-container">
        <Link to="/projects" className="pr-back">
          ← Projects
        </Link>

        <header className="pr-header">
          <div>
            <h1 className="pr-title">{project.title}</h1>
            <p className="pr-subtitle">
              {project.project_type === "group" ? "Group" : "Individual"}{" "}
              project
              {project.max_score && ` · Max ${project.max_score} points`}
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {project.status === "draft" && (
              <button className="pr-btn pr-btn--primary" onClick={publish}>
                Publish
              </button>
            )}
            {project.status === "published" && (
              <>
                <button
                  className="pr-btn pr-btn--primary"
                  onClick={() => setShowAssign(true)}
                >
                  Assign to batch
                </button>
                <button className="pr-btn" onClick={closeProject}>
                  Close project
                </button>
              </>
            )}
          </div>
        </header>

        <div style={{ marginBottom: 16 }}>
          <span className={`pr-status pr-status--${project.status}`}>
            {project.status}
          </span>
        </div>

        {error && <div className="pr-alert pr-alert--error">{error}</div>}
        {success && <div className="pr-alert pr-alert--success">{success}</div>}

        {/* Assigned batches */}
        {project.assignments?.length > 0 && (
          <div style={{ marginBottom: 24 }}>
            <h2 className="pr-detail-section-title">
              Assigned to batches ({project.assignments.length})
            </h2>
            <div className="pr-table-wrap">
              <table className="pr-table">
                <thead>
                  <tr>
                    <th>Batch</th>
                    <th>Due</th>
                  </tr>
                </thead>
                <tbody>
                  {project.assignments.map((a) => (
                    <tr key={a.id}>
                      <td>
                        {a.batch_name}{" "}
                        <span
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          ({a.batch_code})
                        </span>
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {a.due_at
                          ? new Date(a.due_at).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Submissions */}
        <h2 className="pr-detail-section-title">
          Submissions ({submissions.length})
        </h2>
        {submissions.length === 0 ? (
          <div className="pr-empty">No submissions yet.</div>
        ) : (
          <div className="pr-table-wrap">
            <table className="pr-table pr-table-clickable">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Attempt</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Score</th>
                </tr>
              </thead>
              <tbody>
                {submissions.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() =>
                      navigate(`/projects/${id}/submissions/${s.id}`)
                    }
                  >
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {s.first_name} {s.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {s.student_email}
                      </div>
                    </td>
                    <td>#{s.submission_number}</td>
                    <td style={{ fontSize: 12 }}>
                      {s.submitted_at
                        ? new Date(s.submitted_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <span className={`pr-status pr-status--${s.status}`}>
                        {STATUS_LABELS[s.status] ?? s.status}
                      </span>
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {s.score !== null && s.score !== undefined
                        ? s.score
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showAssign && (
        <div className="pmodal-backdrop" onClick={() => setShowAssign(false)}>
          <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pmodal-header">
              <h2 className="pmodal-title">Assign to batch</h2>
              <button
                className="pmodal-close"
                onClick={() => setShowAssign(false)}
              >
                ×
              </button>
            </div>
            <div className="pmodal-body">
              <div className="pr-form-field">
                <label className="form-label">Batch *</label>
                <select
                  className="form-input"
                  value={assignBatchId}
                  onChange={(e) => setAssignBatchId(e.target.value)}
                >
                  <option value="">Select a batch…</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.batch_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="pr-form-field">
                <label className="form-label">Due date</label>
                <input
                  type="date"
                  className="form-input"
                  value={assignDueAt}
                  onChange={(e) => setAssignDueAt(e.target.value)}
                />
              </div>
            </div>
            <div className="pmodal-footer">
              <button
                className="pmodal-btn"
                onClick={() => setShowAssign(false)}
              >
                Cancel
              </button>
              <button
                className="pmodal-btn pmodal-btn--primary"
                onClick={assign}
                disabled={!assignBatchId}
              >
                Assign
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
