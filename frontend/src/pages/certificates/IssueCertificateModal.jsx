import { useEffect, useState } from "react";
import { certificateService } from "../../services/certificate.service.js";
import { userService } from "../../services/user.service.js";
import { programService } from "../../services/program.service.js";
import "../programs/ProgramModal.css";
import "./Certificates.css";

export default function IssueCertificateModal({ onClose, onSaved }) {
  const [users, setUsers] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [form, setForm] = useState({
    user_id: "",
    program_id: "",
    batch_id: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    userService
      .list({ limit: 100 })
      .then((res) => setUsers(res?.data ?? []))
      .catch((err) => console.error("users load failed:", err));

    programService
      .list({ limit: 100 })
      .then((res) => setPrograms(res?.data ?? []))
      .catch((err) => console.error("programs load failed:", err));
  }, []);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (!form.user_id) throw new Error("Select a student");
      if (!form.program_id) throw new Error("Select a program");

      await certificateService.issue({
        user_id: form.user_id,
        program_id: form.program_id,
        batch_id: form.batch_id || null,
      });

      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">Issue certificate</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="fin-form-field">
              <label className="form-label">Student *</label>
              <select
                className="form-input"
                value={form.user_id}
                onChange={(e) => setField("user_id", e.target.value)}
                required
                disabled={saving}
              >
                <option value="">Select a student…</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.first_name} {u.last_name} — {u.email}
                  </option>
                ))}
              </select>
            </div>

            <div className="fin-form-field">
              <label className="form-label">Program *</label>
              <select
                className="form-input"
                value={form.program_id}
                onChange={(e) => setField("program_id", e.target.value)}
                required
                disabled={saving}
              >
                <option value="">Select a program…</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div
              style={{
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 6,
                fontSize: 12,
                color: "var(--color-text-muted)",
              }}
            >
              The certificate PDF will be generated automatically with the
              student's name, program, and issue date.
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
              {saving ? "Issuing…" : "Issue certificate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
