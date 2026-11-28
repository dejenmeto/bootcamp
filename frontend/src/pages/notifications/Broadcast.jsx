import { useState } from "react";
import { notificationService } from "../../services/notification.service.js";
import "./Notifications.css";

const ROLES = [
  { value: "", label: "All active users" },
  { value: "student", label: "Students only" },
  { value: "instructor", label: "Instructors only" },
  { value: "mentor", label: "Mentors only" },
  { value: "accountant", label: "Accountants only" },
];

export default function Broadcast() {
  const [form, setForm] = useState({
    title: "",
    body: "",
    linkUrl: "",
    roleCode: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const result = await notificationService.broadcast({
        title: form.title.trim(),
        body: form.body.trim(),
        linkUrl: form.linkUrl.trim() || null,
        roleCode: form.roleCode || null,
      });
      setSuccess(`Broadcast sent to ${result.recipientCount} user(s).`);
      setForm({ title: "", body: "", linkUrl: "", roleCode: form.roleCode });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="notif-page">
      <div className="notif-container">
        <h1 className="notif-title">Broadcast notification</h1>
        <p className="notif-subtitle">
          Send a message to all users or a specific role. Recipients get both
          in-app and email.
        </p>

        <div className="broadcast-card">
          {error && (
            <div
              style={{
                background: "var(--color-danger-soft)",
                color: "var(--color-danger)",
                padding: 12,
                borderRadius: 6,
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              {error}
            </div>
          )}
          {success && (
            <div
              style={{
                background: "var(--color-success-soft)",
                color: "var(--color-success)",
                padding: 12,
                borderRadius: 6,
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              {success}
            </div>
          )}

          <form onSubmit={submit}>
            <div className="broadcast-field">
              <label className="form-label">Recipients *</label>
              <select
                className="form-input"
                value={form.roleCode}
                onChange={(e) => setField("roleCode", e.target.value)}
                disabled={saving}
              >
                {ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="broadcast-field">
              <label className="form-label">Title *</label>
              <input
                className="form-input"
                value={form.title}
                onChange={(e) => setField("title", e.target.value)}
                required
                disabled={saving}
                placeholder="e.g. Welcome to the new cohort!"
              />
            </div>

            <div className="broadcast-field">
              <label className="form-label">Message *</label>
              <textarea
                className="form-input"
                rows={5}
                value={form.body}
                onChange={(e) => setField("body", e.target.value)}
                required
                disabled={saving}
                placeholder="Type your message here…"
              />
              <div className="broadcast-hint">
                Plain text. Each recipient gets it as both an in-app
                notification and an email.
              </div>
            </div>

            <div className="broadcast-field">
              <label className="form-label">Link URL (optional)</label>
              <input
                className="form-input"
                value={form.linkUrl}
                onChange={(e) => setField("linkUrl", e.target.value)}
                disabled={saving}
                placeholder="/my-batches or https://example.com"
              />
              <div className="broadcast-hint">
                Where should clicking the notification take the user?
              </div>
            </div>

            <button
              type="submit"
              className="cert-btn cert-btn--primary"
              disabled={saving || !form.title.trim() || !form.body.trim()}
              style={{ marginTop: 8 }}
            >
              {saving ? "Sending…" : "Send broadcast"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
