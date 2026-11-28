import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { projectService } from "../../services/project.service.js";
import { programService } from "../../services/program.service.js";
import "../programs/ProgramModal.css";
import "./Projects.css";

export default function AdminProjects() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: "",
    description: "",
    instructions: "",
    project_type: "individual",
    max_score: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    console.log("[AdminProjects] loading programs…");
    programService
      .list({ limit: 100 })
      .then((r) => {
        console.log("[AdminProjects] programs response:", r);
        const list = Array.isArray(r) ? r : (r?.data ?? []);
        console.log("[AdminProjects] programs loaded:", list.length);
        setPrograms(list);
        if (list.length > 0) setSelectedProgramId(list[0].id);
      })
      .catch((err) => {
        console.error("[AdminProjects] programs load failed:", err);
      });
  }, []);

  async function load() {
    if (!selectedProgramId) return;
    setLoading(true);
    try {
      setProjects(await projectService.listForProgram(selectedProgramId));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [selectedProgramId]);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await projectService.create(selectedProgramId, {
        title: form.title.trim(),
        description: form.description.trim() || null,
        instructions: form.instructions.trim() || null,
        project_type: form.project_type,
        max_score: form.max_score === "" ? null : Number(form.max_score),
      });
      setSuccess("Project created.");
      setShowCreate(false);
      setForm({
        title: "",
        description: "",
        instructions: "",
        project_type: "individual",
        max_score: "",
      });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pr-page">
      <div className="pr-container">
        <header className="pr-header">
          <div>
            <h1 className="pr-title">Projects</h1>
            <p className="pr-subtitle">
              Build real-world deliverables for your students.
            </p>
          </div>
          <button
            className="pr-btn pr-btn--primary"
            onClick={() => setShowCreate(true)}
            disabled={!selectedProgramId}
          >
            + New project
          </button>
        </header>

        {error && <div className="pr-alert pr-alert--error">{error}</div>}
        {success && <div className="pr-alert pr-alert--success">{success}</div>}

        <div style={{ marginBottom: 16 }}>
          <label className="form-label">Program</label>
          <select
            className="form-input"
            value={selectedProgramId}
            onChange={(e) => setSelectedProgramId(e.target.value)}
            style={{ maxWidth: 400 }}
          >
            {programs.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="pr-empty">Loading projects…</div>
        ) : projects.length === 0 ? (
          <div className="pr-empty">
            <h3>No projects yet for this program</h3>
            <p>Create your first project to get started.</p>
          </div>
        ) : (
          <div className="pr-table-wrap">
            <table className="pr-table pr-table-clickable">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Batches</th>
                  <th>Submissions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id} onClick={() => navigate(`/projects/${p.id}`)}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{p.title}</div>
                      {p.description && (
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                            marginTop: 2,
                          }}
                        >
                          {p.description.slice(0, 80)}
                        </div>
                      )}
                    </td>
                    <td style={{ textTransform: "capitalize", fontSize: 12 }}>
                      {p.project_type}
                    </td>
                    <td>
                      <span className={`pr-status pr-status--${p.status}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>{p.batch_count ?? 0}</td>
                    <td>{p.submission_count ?? 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showCreate && (
        <div className="pmodal-backdrop" onClick={() => setShowCreate(false)}>
          <div
            className="pmodal-card"
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="pmodal-header">
              <h2 className="pmodal-title">Create project</h2>
              <button
                className="pmodal-close"
                onClick={() => setShowCreate(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={submit}>
              <div className="pmodal-body">
                <div className="pr-form-field">
                  <label className="form-label">Title *</label>
                  <input
                    className="form-input"
                    value={form.title}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, title: e.target.value }))
                    }
                    required
                    disabled={saving}
                    placeholder="e.g. Portfolio Website"
                  />
                </div>

                <div className="pr-form-row">
                  <div className="pr-form-field">
                    <label className="form-label">Type</label>
                    <select
                      className="form-input"
                      value={form.project_type}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, project_type: e.target.value }))
                      }
                      disabled={saving}
                    >
                      <option value="individual">Individual</option>
                      <option value="group">Group</option>
                    </select>
                  </div>
                  <div className="pr-form-field">
                    <label className="form-label">Max score</label>
                    <input
                      className="form-input"
                      type="number"
                      min="0"
                      value={form.max_score}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, max_score: e.target.value }))
                      }
                      placeholder="e.g. 100"
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="pr-form-field">
                  <label className="form-label">Description</label>
                  <textarea
                    className="form-input"
                    rows={3}
                    value={form.description}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, description: e.target.value }))
                    }
                    disabled={saving}
                    placeholder="What is this project about?"
                  />
                </div>

                <div className="pr-form-field">
                  <label className="form-label">Instructions</label>
                  <textarea
                    className="form-input"
                    rows={6}
                    value={form.instructions}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, instructions: e.target.value }))
                    }
                    disabled={saving}
                    placeholder="Detailed requirements, deliverables, evaluation criteria…"
                  />
                </div>
              </div>
              <div className="pmodal-footer">
                <button
                  type="button"
                  className="pmodal-btn"
                  onClick={() => setShowCreate(false)}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pmodal-btn pmodal-btn--primary"
                  disabled={saving || !form.title.trim()}
                >
                  {saving ? "Creating…" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
