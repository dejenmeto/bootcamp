import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { certificateService } from "../../services/certificate.service.js";
import "../programs/ProgramModal.css";
import "./Certificates.css";

export default function TemplatesPage() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const list = await certificateService.listTemplates();
      setTemplates(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await certificateService.createTemplate({
        name: form.name.trim(),
        description: form.description.trim() || null,
        template_data: {},
      });
      setSuccess("Template created.");
      setShowForm(false);
      setForm({ name: "", description: "" });
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(t) {
    if (!confirm(`Delete template "${t.name}"?`)) return;
    try {
      await certificateService.deleteTemplate(t.id);
      setSuccess("Template deleted.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="cert-page">
      <div className="cert-container">
        <Link to="/certificates" className="cert-back">
          ← Certificates
        </Link>

        <header className="cert-header">
          <div>
            <h1 className="cert-title">Certificate Templates</h1>
            <p className="cert-subtitle">
              Optional templates for organizing certificates by program type.
            </p>
          </div>
          <button
            className="cert-btn cert-btn--primary"
            onClick={() => setShowForm(true)}
          >
            + New template
          </button>
        </header>

        {error && <div className="cert-alert cert-alert--error">{error}</div>}
        {success && (
          <div className="cert-alert cert-alert--success">{success}</div>
        )}

        {showForm && (
          <form
            onSubmit={submit}
            style={{
              background: "var(--color-surface)",
              border: "1px solid var(--color-border)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-4)",
              marginBottom: "var(--space-4)",
            }}
          >
            <div className="fin-form-field">
              <label className="form-label">Template name *</label>
              <input
                className="form-input"
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                required
                disabled={saving}
              />
            </div>
            <div className="fin-form-field">
              <label className="form-label">Description</label>
              <input
                className="form-input"
                value={form.description}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                disabled={saving}
              />
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="cert-btn"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cert-btn cert-btn--primary"
                disabled={saving || !form.name.trim()}
              >
                {saving ? "Creating…" : "Create template"}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="cert-empty">Loading templates…</div>
        ) : templates.length === 0 ? (
          <div className="cert-empty">
            <h3>No templates yet</h3>
            <p>Templates are optional — certificates work without them.</p>
          </div>
        ) : (
          <div>
            {templates.map((t) => (
              <div key={t.id} className="template-item">
                <div>
                  <div className="template-name">{t.name}</div>
                  {t.description && (
                    <div className="template-desc">{t.description}</div>
                  )}
                  <div className="template-desc">
                    Created {new Date(t.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="template-actions">
                  <button
                    className="cert-btn cert-btn--sm cert-btn--danger"
                    onClick={() => remove(t)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
