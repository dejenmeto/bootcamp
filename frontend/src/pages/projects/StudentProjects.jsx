import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { projectService } from "../../services/project.service.js";
import "./Projects.css";

const STATUS_LABELS = {
  not_submitted: "Not submitted",
  submitted: "Submitted",
  under_review: "Under review",
  revision_requested: "Revision requested",
  accepted: "Accepted",
  rejected: "Rejected",
};

export default function StudentProjects() {
  const { batchId } = useParams();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await projectService.listMyProjects(batchId);
        setProjects(list);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [batchId]);

  return (
    <div className="pr-page">
      <div className="pr-container">
        <Link to={`/learning/${batchId}`} className="pr-back">
          ← Back to curriculum
        </Link>

        <header className="pr-header">
          <div>
            <h1 className="pr-title">Projects</h1>
            <p className="pr-subtitle">
              Real deliverables you need to build for this batch.
            </p>
          </div>
        </header>

        {error && <div className="pr-alert pr-alert--error">{error}</div>}

        {loading ? (
          <div className="pr-empty">Loading projects…</div>
        ) : projects.length === 0 ? (
          <div className="pr-empty">
            <h3>No projects assigned yet</h3>
            <p>Once your instructor assigns a project, it will appear here.</p>
          </div>
        ) : (
          <div className="pr-grid">
            {projects.map((p) => {
              const status = p.latest_status ?? "not_submitted";
              return (
                <Link
                  key={p.id}
                  to={`/learning/${batchId}/projects/${p.id}`}
                  className="pr-card"
                >
                  <div className="pr-card-header">
                    <h3 className="pr-card-title">{p.title}</h3>
                    <span className={`pr-status pr-status--${status}`}>
                      {STATUS_LABELS[status] ?? status}
                    </span>
                  </div>
                  {p.description && (
                    <p className="pr-card-desc">{p.description}</p>
                  )}
                  <div className="pr-card-meta">
                    <span>
                      {p.project_type === "group"
                        ? "👥 Group"
                        : "👤 Individual"}
                    </span>
                    {p.max_score && <span>Max {p.max_score} points</span>}
                    {p.due_at && (
                      <span>Due {new Date(p.due_at).toLocaleDateString()}</span>
                    )}
                    {p.submission_count > 0 && (
                      <span>{p.submission_count} submission(s)</span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
