import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { curriculumService } from "../../services/curriculum.service.js";
import { contentService } from "../../services/content.service.js";
import "../programs/ProgramModal.css";
import "./LessonEditor.css";

const RESOURCE_ICONS = {
  video: "▶",
  pdf: "📄",
  document: "📄",
  text: "📝",
  code: "💻",
  external_link: "🔗",
  project_file: "📦",
  design_file: "🎨",
  checklist: "☑",
  assignment: "📋",
  question: "❓",
};

const TABS = [
  { id: "video", label: "Video (URL)", type: "video" },
  { id: "file", label: "Upload file", type: "pdf" },
  { id: "code", label: "Code repo (URL)", type: "code" },
  { id: "note", label: "Note (text)", type: "text" },
  { id: "link", label: "External link", type: "external_link" },
];

export default function LessonEditor() {
  const { batchId, lessonId } = useParams();

  const [lesson, setLesson] = useState(null);
  const [resources, setResources] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [activeTab, setActiveTab] = useState("video");
  const [adding, setAdding] = useState(false);

  // form state per tab
  const [videoUrl, setVideoUrl] = useState("");
  const [videoTitle, setVideoTitle] = useState("");
  const [codeUrl, setCodeUrl] = useState("");
  const [codeTitle, setCodeTitle] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [linkTitle, setLinkTitle] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState("");

  // checklist editing
  const [editingChecklist, setEditingChecklist] = useState(null);
  const [checklistItems, setChecklistItems] = useState([]);
  const [savingChecklist, setSavingChecklist] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      // Load lesson meta — curriculumService already has phase/week/session/lesson get
      const l = await curriculumService.getLessonById(lessonId);
      setLesson(l);

      const [res, cls] = await Promise.all([
        contentService.listLessonResources(lessonId),
        contentService.listLessonChecklists(lessonId),
      ]);
      setResources(res);
      setChecklists(cls);
    } catch (err) {
      setError(err.message ?? "Failed to load lesson");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [lessonId]);

  function clearMessages() {
    setError(null);
    setSuccess(null);
  }

  async function addResource() {
    setAdding(true);
    clearMessages();
    try {
      let payload = null;

      if (activeTab === "video") {
        if (!videoTitle.trim() || !videoUrl.trim())
          throw new Error("Title and URL required");
        payload = {
          title: videoTitle,
          resource_type: "video",
          external_url: videoUrl,
        };
      } else if (activeTab === "code") {
        if (!codeTitle.trim() || !codeUrl.trim())
          throw new Error("Title and URL required");
        payload = {
          title: codeTitle,
          resource_type: "code",
          external_url: codeUrl,
        };
      } else if (activeTab === "note") {
        if (!noteTitle.trim() || !noteContent.trim())
          throw new Error("Title and content required");
        payload = {
          title: noteTitle,
          resource_type: "text",
          content_text: noteContent,
        };
      } else if (activeTab === "link") {
        if (!linkTitle.trim() || !linkUrl.trim())
          throw new Error("Title and URL required");
        payload = {
          title: linkTitle,
          resource_type: "external_link",
          external_url: linkUrl,
        };
      } else if (activeTab === "file") {
        if (!uploadFile) throw new Error("Choose a file");
        const file = await contentService.uploadFile(uploadFile);
        payload = {
          title: uploadTitle.trim() || file.original_name,
          resource_type: uploadFile.type.startsWith("image/")
            ? "design_file"
            : "pdf",
          file_id: file.id,
        };
      }

      const resource = await contentService.createResource(payload);
      await contentService.attachResource(lessonId, resource.id);

      setSuccess("Resource added.");
      setVideoUrl("");
      setVideoTitle("");
      setCodeUrl("");
      setCodeTitle("");
      setNoteTitle("");
      setNoteContent("");
      setLinkUrl("");
      setLinkTitle("");
      setUploadFile(null);
      setUploadTitle("");

      await load();
    } catch (err) {
      setError(err.message ?? "Failed to add resource");
    } finally {
      setAdding(false);
    }
  }

  async function moveResource(resourceId, direction) {
    const ids = resources.map((r) => r.id);
    const idx = ids.indexOf(resourceId);
    if (idx === -1) return;
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= ids.length) return;
    [ids[idx], ids[newIdx]] = [ids[newIdx], ids[idx]];
    try {
      await contentService.reorderResources(lessonId, ids);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function removeResource(resourceId) {
    if (!confirm("Remove this resource from the lesson?")) return;
    clearMessages();
    try {
      await contentService.detachResource(lessonId, resourceId);
      await contentService.deleteResource(resourceId);
      setSuccess("Resource removed.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startCreateChecklist() {
    setEditingChecklist({ id: null, title: "", description: "" });
    setChecklistItems([{ title: "", is_required: true }]);
  }

  function startEditChecklist(checklist) {
    setEditingChecklist({
      id: checklist.id,
      title: checklist.title,
      description: checklist.description ?? "",
    });
    setChecklistItems(
      checklist.items.map((i) => ({
        title: i.title,
        is_required: i.is_required,
      })),
    );
  }

  function cancelChecklist() {
    setEditingChecklist(null);
    setChecklistItems([]);
  }

  function addChecklistItem() {
    setChecklistItems((items) => [...items, { title: "", is_required: true }]);
  }

  function updateChecklistItem(idx, field, value) {
    setChecklistItems((items) =>
      items.map((it, i) => (i === idx ? { ...it, [field]: value } : it)),
    );
  }

  function removeChecklistItem(idx) {
    setChecklistItems((items) => items.filter((_, i) => i !== idx));
  }

  async function saveChecklist() {
    setSavingChecklist(true);
    clearMessages();
    try {
      const items = checklistItems
        .filter((i) => i.title.trim())
        .map((i) => ({ title: i.title.trim(), is_required: i.is_required }));

      if (items.length === 0) throw new Error("Add at least one item");

      if (editingChecklist.id) {
        await contentService.updateChecklist(editingChecklist.id, {
          title: editingChecklist.title,
          description: editingChecklist.description || null,
        });
        await contentService.replaceChecklistItems(editingChecklist.id, items);
      } else {
        await contentService.createChecklist({
          title: editingChecklist.title,
          description: editingChecklist.description || null,
          checklist_type: "lesson",
          lesson_id: lessonId,
          items,
        });
      }

      setSuccess("Checklist saved.");
      cancelChecklist();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingChecklist(false);
    }
  }

  async function deleteChecklist(id) {
    if (!confirm("Delete this checklist?")) return;
    clearMessages();
    try {
      await contentService.deleteChecklist(id);
      setSuccess("Checklist deleted.");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="le-page">
        <div className="le-container">
          <div className="le-empty">Loading lesson…</div>
        </div>
      </div>
    );
  }

  if (!lesson) {
    return (
      <div className="le-page">
        <div className="le-container">
          <Link to={`/curriculum`} className="le-back">
            ← Back
          </Link>
          <div className="le-alert le-alert--error">
            {error ?? "Lesson not found"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="le-page">
      <div className="le-container">
        <Link to="/curriculum" className="le-back">
          ← Back to curriculum
        </Link>

        <div className="le-breadcrumb">
          {lesson.session_title} · {lesson.week_title} · {lesson.phase_title}
        </div>
        <h1 className="le-title">{lesson.title}</h1>
        <p className="le-subtitle">
          {lesson.description || "Edit content and resources for this lesson."}
        </p>

        {error && <div className="le-alert le-alert--error">{error}</div>}
        {success && <div className="le-alert le-alert--success">{success}</div>}

        {/* ===== RESOURCES ===== */}
        <div className="le-section">
          <h2 className="le-section-title">Resources ({resources.length})</h2>
          <p className="le-section-hint">
            Attach videos, reading, code repos, notes, and links. Students see
            them in this order.
          </p>

          {resources.length === 0 ? (
            <div className="le-empty">
              No resources attached yet. Add one below.
            </div>
          ) : (
            <div className="le-resources">
              {resources.map((r, idx) => (
                <div key={r.id} className="le-resource">
                  <div className="le-resource-icon">
                    {RESOURCE_ICONS[r.resource_type] ?? "📎"}
                  </div>
                  <div className="le-resource-body">
                    <div className="le-resource-title">{r.title}</div>
                    <div className="le-resource-meta">
                      {r.resource_type}
                      {r.external_url &&
                        ` · ${r.external_url.slice(0, 60)}${r.external_url.length > 60 ? "…" : ""}`}
                      {r.mime_type && ` · ${r.mime_type}`}
                      {r.is_required && " · required"}
                    </div>
                  </div>
                  <div className="le-resource-actions">
                    <button
                      type="button"
                      className="le-resource-btn"
                      onClick={() => moveResource(r.id, -1)}
                      disabled={idx === 0}
                      title="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="le-resource-btn"
                      onClick={() => moveResource(r.id, 1)}
                      disabled={idx === resources.length - 1}
                      title="Move down"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="le-resource-btn le-resource-btn--danger"
                      onClick={() => removeResource(r.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ===== ADD RESOURCE ===== */}
          <div className="le-add-form">
            <div className="le-tabs">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`le-tab${activeTab === t.id ? " le-tab--active" : ""}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === "video" && (
              <>
                <div className="le-field">
                  <label className="form-label">Title</label>
                  <input
                    className="form-input"
                    value={videoTitle}
                    onChange={(e) => setVideoTitle(e.target.value)}
                    placeholder="e.g. Intro to HTML (10 min)"
                    disabled={adding}
                  />
                </div>
                <div className="le-field">
                  <label className="form-label">
                    YouTube / Vimeo / any video URL
                  </label>
                  <input
                    className="form-input"
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    disabled={adding}
                  />
                </div>
              </>
            )}

            {activeTab === "file" && (
              <>
                <div className="le-field">
                  <label className="form-label">
                    Upload (PDF, image, audio — max 100 MB)
                  </label>
                  <label className="le-file-input">
                    <input
                      type="file"
                      onChange={(e) =>
                        setUploadFile(e.target.files?.[0] ?? null)
                      }
                      disabled={adding}
                    />
                    {uploadFile
                      ? `Selected: ${uploadFile.name}`
                      : "Click to choose a file"}
                  </label>
                </div>
                <div className="le-field">
                  <label className="form-label">
                    Title (optional — defaults to filename)
                  </label>
                  <input
                    className="form-input"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Week 1 reading material"
                    disabled={adding}
                  />
                </div>
              </>
            )}

            {activeTab === "code" && (
              <>
                <div className="le-field">
                  <label className="form-label">Title</label>
                  <input
                    className="form-input"
                    value={codeTitle}
                    onChange={(e) => setCodeTitle(e.target.value)}
                    placeholder="e.g. Starter repo"
                    disabled={adding}
                  />
                </div>
                <div className="le-field">
                  <label className="form-label">GitHub / repo URL</label>
                  <input
                    className="form-input"
                    type="url"
                    value={codeUrl}
                    onChange={(e) => setCodeUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    disabled={adding}
                  />
                </div>
              </>
            )}

            {activeTab === "note" && (
              <>
                <div className="le-field">
                  <label className="form-label">Title</label>
                  <input
                    className="form-input"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="e.g. Quick reference"
                    disabled={adding}
                  />
                </div>
                <div className="le-field">
                  <label className="form-label">Content</label>
                  <textarea
                    className="form-input"
                    rows={6}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Markdown or plain text…"
                    disabled={adding}
                  />
                </div>
              </>
            )}

            {activeTab === "link" && (
              <>
                <div className="le-field">
                  <label className="form-label">Title</label>
                  <input
                    className="form-input"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    placeholder="e.g. MDN Web Docs"
                    disabled={adding}
                  />
                </div>
                <div className="le-field">
                  <label className="form-label">URL</label>
                  <input
                    className="form-input"
                    type="url"
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    placeholder="https://..."
                    disabled={adding}
                  />
                </div>
              </>
            )}

            <div className="le-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={addResource}
                disabled={adding}
              >
                {adding ? "Adding…" : "Add resource"}
              </button>
            </div>
          </div>
        </div>

        {/* ===== CHECKLISTS ===== */}
        <div className="le-section">
          <div className="le-checklist-header">
            <div>
              <h2 className="le-section-title" style={{ marginBottom: 4 }}>
                Lesson checklist ({checklists.length})
              </h2>
              <p className="le-section-hint" style={{ marginBottom: 0 }}>
                A "todo list" students must complete. Use for exercise steps.
              </p>
            </div>
            {!editingChecklist && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={startCreateChecklist}
              >
                + New checklist
              </button>
            )}
          </div>

          {checklists.length === 0 && !editingChecklist && (
            <div className="le-empty">No checklist for this lesson yet.</div>
          )}

          {checklists.map((cl) => (
            <div
              key={cl.id}
              style={{
                marginTop: 12,
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 6,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  marginBottom: 8,
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>
                    {cl.title}
                  </div>
                  {cl.description && (
                    <div
                      style={{
                        fontSize: 12,
                        color: "var(--color-text-muted)",
                        marginTop: 2,
                      }}
                    >
                      {cl.description}
                    </div>
                  )}
                  <div
                    style={{
                      fontSize: 12,
                      color: "var(--color-text-muted)",
                      marginTop: 4,
                    }}
                  >
                    {cl.items.length} items ·{" "}
                    {cl.items.filter((i) => i.is_required).length} required
                  </div>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    className="le-resource-btn"
                    onClick={() => startEditChecklist(cl)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="le-resource-btn le-resource-btn--danger"
                    onClick={() => deleteChecklist(cl.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <ol
                style={{
                  margin: 0,
                  paddingLeft: 18,
                  fontSize: 13,
                  lineHeight: 1.7,
                }}
              >
                {cl.items.map((it) => (
                  <li key={it.id}>
                    {it.title}
                    {!it.is_required && (
                      <span
                        style={{
                          color: "var(--color-text-subtle)",
                          fontSize: 11,
                        }}
                      >
                        {" "}
                        (optional)
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </div>
          ))}

          {editingChecklist && (
            <div
              style={{
                marginTop: 16,
                padding: 12,
                border: "1px solid var(--color-border)",
                borderRadius: 6,
              }}
            >
              <div className="le-field">
                <label className="form-label">Checklist title *</label>
                <input
                  className="form-input"
                  value={editingChecklist.title}
                  onChange={(e) =>
                    setEditingChecklist((c) => ({
                      ...c,
                      title: e.target.value,
                    }))
                  }
                  placeholder="e.g. HTML basics — todo"
                  disabled={savingChecklist}
                />
              </div>

              <div className="le-field">
                <label className="form-label">Description (optional)</label>
                <input
                  className="form-input"
                  value={editingChecklist.description}
                  onChange={(e) =>
                    setEditingChecklist((c) => ({
                      ...c,
                      description: e.target.value,
                    }))
                  }
                  disabled={savingChecklist}
                />
              </div>

              <div className="form-label" style={{ marginTop: 12 }}>
                Items
              </div>
              <div className="le-checklist-items" style={{ marginTop: 6 }}>
                {checklistItems.map((item, idx) => (
                  <div key={idx} className="le-checklist-item">
                    <input
                      type="checkbox"
                      checked={item.is_required}
                      onChange={(e) =>
                        updateChecklistItem(
                          idx,
                          "is_required",
                          e.target.checked,
                        )
                      }
                      title="Required?"
                      disabled={savingChecklist}
                    />
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        updateChecklistItem(idx, "title", e.target.value)
                      }
                      placeholder="Item text"
                      disabled={savingChecklist}
                    />
                    <button
                      type="button"
                      className="le-checklist-delete"
                      onClick={() => removeChecklistItem(idx)}
                      disabled={savingChecklist}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: 8 }}>
                <button
                  type="button"
                  className="le-resource-btn"
                  onClick={addChecklistItem}
                  disabled={savingChecklist}
                >
                  + Add item
                </button>
              </div>

              <div className="le-actions">
                <button
                  type="button"
                  className="btn"
                  style={{
                    borderColor: "var(--color-border-strong)",
                    background: "var(--color-surface)",
                    color: "var(--color-text)",
                  }}
                  onClick={cancelChecklist}
                  disabled={savingChecklist}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={saveChecklist}
                  disabled={savingChecklist}
                >
                  {savingChecklist ? "Saving…" : "Save checklist"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
