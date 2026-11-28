import { useEffect, useState } from "react";
import { liveSessionService } from "../../services/live-session.service.js";
import "../programs/ProgramModal.css";
import "./LiveSessions.css";

const PROVIDERS = [
  { value: "", label: "Other / custom URL" },
  { value: "zoom", label: "Zoom" },
  { value: "google_meet", label: "Google Meet" },
  { value: "teams", label: "Microsoft Teams" },
  { value: "jitsi", label: "Jitsi" },
];

function toLocalDateTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(localStr) {
  if (!localStr) return null;
  return new Date(localStr).toISOString();
}

export default function SessionFormModal({
  batchId,
  session,
  onClose,
  onSaved,
}) {
  const editing = !!session;

  const [form, setForm] = useState({
    title: "",
    description: "",
    meeting_provider: "",
    meeting_url: "",
    starts_at: "",
    ends_at: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (session) {
      setForm({
        title: session.title ?? "",
        description: session.description ?? "",
        meeting_provider: session.meeting_provider ?? "",
        meeting_url: session.meeting_url ?? "",
        starts_at: toLocalDateTime(session.starts_at),
        ends_at: toLocalDateTime(session.ends_at),
      });
    } else {
      // Default: 1 hour from now
      const start = new Date(Date.now() + 60 * 60 * 1000);
      const end = new Date(Date.now() + 2 * 60 * 60 * 1000);
      setForm((f) => ({
        ...f,
        starts_at: toLocalDateTime(start.toISOString()),
        ends_at: toLocalDateTime(end.toISOString()),
      }));
    }
  }, [session]);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        meeting_provider: form.meeting_provider || null,
        meeting_url: form.meeting_url.trim() || null,
        starts_at: toIso(form.starts_at),
        ends_at: toIso(form.ends_at),
      };
      const saved = editing
        ? await liveSessionService.update(session.id, payload)
        : await liveSessionService.create(batchId, payload);
      onSaved(saved);
    } catch (err) {
      setError(err.message ?? "Failed to save session");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">
            {editing ? `Edit "${session.title}"` : "New live session"}
          </h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="ls-modal-field">
              <label className="form-label">Title *</label>
              <input
                className="form-input"
                name="title"
                value={form.title}
                onChange={onChange}
                required
                disabled={saving}
                placeholder="e.g. Mon AM — Intro to HTML"
              />
            </div>

            <div className="ls-modal-field">
              <label className="form-label">Description</label>
              <textarea
                className="form-input"
                name="description"
                rows={2}
                value={form.description}
                onChange={onChange}
                disabled={saving}
              />
            </div>

            <div className="ls-modal-row">
              <div className="ls-modal-field">
                <label className="form-label">Starts at *</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  name="starts_at"
                  value={form.starts_at}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
              <div className="ls-modal-field">
                <label className="form-label">Ends at *</label>
                <input
                  className="form-input"
                  type="datetime-local"
                  name="ends_at"
                  value={form.ends_at}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
            </div>

            <div className="ls-modal-row">
              <div className="ls-modal-field">
                <label className="form-label">Meeting provider</label>
                <select
                  className="form-input"
                  name="meeting_provider"
                  value={form.meeting_provider}
                  onChange={onChange}
                  disabled={saving}
                >
                  {PROVIDERS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ls-modal-field">
                <label className="form-label">Meeting URL</label>
                <input
                  className="form-input"
                  type="url"
                  name="meeting_url"
                  value={form.meeting_url}
                  onChange={onChange}
                  disabled={saving}
                  placeholder="https://zoom.us/j/..."
                />
              </div>
            </div>
          </div>

          <div className="pmodal-footer">
            <button
              type="button"
              className="pmodal-btn"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pmodal-btn pmodal-btn--primary"
              disabled={saving}
            >
              {saving ? "Saving…" : editing ? "Save changes" : "Create session"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
