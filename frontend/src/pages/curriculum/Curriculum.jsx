import { useEffect, useState } from "react";
import { programService } from "../../services/program.service.js";
import { curriculumService } from "../../services/curriculum.service.js";
import CurriculumTree from "./CurriculumTree.jsx";
import NodeModal from "./NodeModal.jsx";
import "./Curriculum.css";

export default function Curriculum() {
  const [programs, setPrograms] = useState([]);
  const [selectedProgramId, setSelectedProgramId] = useState("");
  const [versions, setVersions] = useState([]);
  const [selectedVersionId, setSelectedVersionId] = useState("");
  const [tree, setTree] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [modal, setModal] = useState(null); // { type, parentId, node? }
  const [newVersionOpen, setNewVersionOpen] = useState(false);
  const [newVersionTitle, setNewVersionTitle] = useState("");
  const [creatingVersion, setCreatingVersion] = useState(false);

  // Load programs once
  useEffect(() => {
    (async () => {
      try {
        const result = await programService.list({ limit: 100 });
        setPrograms(result.data);
        if (result.data.length > 0) {
          setSelectedProgramId(result.data[0].id);
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, []);

  // Load versions when program changes
  useEffect(() => {
    if (!selectedProgramId) {
      setVersions([]);
      setSelectedVersionId("");
      setTree(null);
      return;
    }
    (async () => {
      try {
        const list = await curriculumService.listVersions(selectedProgramId);
        setVersions(list);
        if (list.length > 0) {
          setSelectedVersionId(list[0].id);
        } else {
          setSelectedVersionId("");
          setTree(null);
        }
      } catch (err) {
        setError(err.message);
      }
    })();
  }, [selectedProgramId]);

  // Load tree when version changes
  useEffect(() => {
    if (!selectedVersionId) {
      setTree(null);
      return;
    }
    loadTree(selectedVersionId);
  }, [selectedVersionId]);

  async function loadTree(versionId) {
    setLoading(true);
    setError(null);
    try {
      const t = await curriculumService.getTree(versionId);
      setTree(t);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function reload() {
    if (selectedVersionId) loadTree(selectedVersionId);
  }

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  const selectedVersion =
    versions.find((v) => v.id === selectedVersionId) ?? null;
  const locked = selectedVersion?.status === "published";

  async function handleAction(action, payload) {
    if (action === "add" || action === "edit") {
      setModal({
        type: payload.type,
        parentId: payload.parentId,
        node: payload.node,
      });
    } else if (action === "delete") {
      await deleteNode(payload);
    }
  }

  async function deleteNode({ type, parentId, node }) {
    if (!confirm(`Delete "${node.title}"? All its children will be removed.`))
      return;
    clearMessages();
    try {
      if (type === "phase")
        await curriculumService.deletePhase(parentId, node.id);
      else if (type === "week")
        await curriculumService.deleteWeek(parentId, node.id);
      else if (type === "session")
        await curriculumService.deleteSession(parentId, node.id);
      else if (type === "lesson")
        await curriculumService.deleteLesson(parentId, node.id);
      setSuccess(`${type} deleted.`);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function publishVersion() {
    if (!confirm("Publish this version? It becomes immutable.")) return;
    clearMessages();
    try {
      await curriculumService.publishVersion(
        selectedProgramId,
        selectedVersionId,
      );
      setSuccess("Version published.");
      const list = await curriculumService.listVersions(selectedProgramId);
      setVersions(list);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function archiveVersion() {
    if (!confirm("Archive this version?")) return;
    clearMessages();
    try {
      await curriculumService.archiveVersion(
        selectedProgramId,
        selectedVersionId,
      );
      setSuccess("Version archived.");
      const list = await curriculumService.listVersions(selectedProgramId);
      setVersions(list);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createVersion(e) {
    e.preventDefault();
    if (!newVersionTitle.trim()) return;
    setCreatingVersion(true);
    clearMessages();
    try {
      const v = await curriculumService.createVersion(selectedProgramId, {
        title: newVersionTitle.trim(),
      });
      setNewVersionOpen(false);
      setNewVersionTitle("");
      const list = await curriculumService.listVersions(selectedProgramId);
      setVersions(list);
      setSelectedVersionId(v.id);
      setSuccess("New version created.");
    } catch (err) {
      setError(err.message);
    } finally {
      setCreatingVersion(false);
    }
  }

  return (
    <div className="curriculum-page">
      <div className="curriculum-container">
        <header className="curriculum-header">
          <h1 className="curriculum-title">Curriculum</h1>
          <p className="curriculum-subtitle">
            Author phases, weeks, sessions, and lessons. Publishing locks a
            version.
          </p>
        </header>

        {error && (
          <div className="curriculum-alert curriculum-alert--error">
            {error}
          </div>
        )}
        {success && (
          <div className="curriculum-alert curriculum-alert--success">
            {success}
          </div>
        )}

        <div className="curriculum-controls">
          <div className="curriculum-control-group">
            <label className="curriculum-control-label" htmlFor="program">
              Program
            </label>
            <select
              id="program"
              className="form-input"
              value={selectedProgramId}
              onChange={(e) => {
                setSelectedProgramId(e.target.value);
                clearMessages();
              }}
            >
              {programs.length === 0 && (
                <option value="">No programs yet</option>
              )}
              {programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="curriculum-control-group">
            <label className="curriculum-control-label" htmlFor="version">
              Version
            </label>
            <select
              id="version"
              className="form-input"
              value={selectedVersionId}
              onChange={(e) => {
                setSelectedVersionId(e.target.value);
                clearMessages();
              }}
              disabled={versions.length === 0}
            >
              {versions.length === 0 && (
                <option value="">No versions yet</option>
              )}
              {versions.map((v) => (
                <option key={v.id} value={v.id}>
                  v{v.version_number} · {v.title} ({v.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setNewVersionOpen(true)}
              disabled={!selectedProgramId}
            >
              + New version
            </button>
          </div>
        </div>

        {selectedVersion && (
          <div className="curriculum-version-bar">
            <div className="curriculum-version-info">
              <h2 className="curriculum-version-title">
                v{selectedVersion.version_number} · {selectedVersion.title}
              </h2>
              <div className="curriculum-version-meta">
                {selectedVersion.phase_count} phase
                {selectedVersion.phase_count === 1 ? "" : "s"}
                {selectedVersion.published_at &&
                  ` · published ${new Date(selectedVersion.published_at).toLocaleDateString()}`}
              </div>
            </div>

            <span
              className={`curriculum-version-status curriculum-version-status--${selectedVersion.status}`}
            >
              {selectedVersion.status}
            </span>

            {selectedVersion.status === "draft" && (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    setModal({ type: "phase", parentId: selectedVersionId })
                  }
                >
                  + Add phase
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={publishVersion}
                >
                  Publish
                </button>
              </>
            )}

            {selectedVersion.status === "published" && (
              <button
                type="button"
                className="btn programs-btn-secondary"
                onClick={archiveVersion}
              >
                Archive
              </button>
            )}
          </div>
        )}

        {loading ? (
          <div className="curriculum-tree-empty">Loading curriculum…</div>
        ) : !selectedVersionId ? (
          <div className="curriculum-tree-empty">
            Create a version to start authoring curriculum.
          </div>
        ) : (
          <>
            <CurriculumTree
              tree={tree}
              locked={locked}
              onAction={handleAction}
            />

            {/* Bottom padding & footer banner */}
            <div className="curriculum-footer-pad">
              {tree?.phases?.length > 0 && (
                <div className="curriculum-end-banner">
                  <span className="curriculum-end-icon">🎓</span>
                  <div>
                    <h3>End of Curriculum</h3>
                    <p>You've reached the end of this version.</p>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {modal && (
        <NodeModal
          type={modal.type}
          parentId={modal.parentId}
          node={modal.node}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            setSuccess("Saved.");
            reload();
          }}
        />
      )}

      {newVersionOpen && (
        <div
          className="pmodal-backdrop"
          onClick={() => setNewVersionOpen(false)}
        >
          <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
            <div className="pmodal-header">
              <h2 className="pmodal-title">New curriculum version</h2>
              <button
                className="pmodal-close"
                onClick={() => setNewVersionOpen(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={createVersion}>
              <div className="pmodal-body">
                <div className="pmodal-field">
                  <label className="form-label">Title *</label>
                  <input
                    className="form-input"
                    value={newVersionTitle}
                    onChange={(e) => setNewVersionTitle(e.target.value)}
                    placeholder="e.g. Version 2 — 2026 refresh"
                    required
                    disabled={creatingVersion}
                  />
                </div>
              </div>
              <div className="pmodal-footer">
                <button
                  type="button"
                  className="pmodal-btn"
                  onClick={() => setNewVersionOpen(false)}
                  disabled={creatingVersion}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="pmodal-btn pmodal-btn--primary"
                  disabled={creatingVersion || !newVersionTitle.trim()}
                >
                  {creatingVersion ? "Creating…" : "Create version"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
