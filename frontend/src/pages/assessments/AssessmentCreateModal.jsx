import { useState } from "react";
import { assessmentService } from "../../services/assessment.service.js";
import "../programs/ProgramModal.css";
import "./Assessments.css";

const TYPES = [
  { value: "exam", label: "Exam" },
  { value: "quiz", label: "Quiz" },
  { value: "assignment", label: "Assignment" },
  { value: "practical", label: "Practical" },
  { value: "project", label: "Project" },
];

export default function AssessmentCreateModal({ phaseId, onClose, onCreated }) {
  const [form, setForm] = useState({
    title: "",
    description: "",
    assessment_type: "quiz",
    total_marks: 100,
    pass_mark: 70,
    duration_minutes: "",
    max_attempts: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        assessment_type: form.assessment_type,
        total_marks: Number(form.total_marks),
        pass_mark: Number(form.pass_mark),
        duration_minutes:
          form.duration_minutes === "" ? null : Number(form.duration_minutes),
        max_attempts:
          form.max_attempts === "" ? null : Number(form.max_attempts),
      };
      const created = await assessmentService.createForPhase(phaseId, payload);
      onCreated(created);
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
          <h2 className="pmodal-title">Create assessment</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="pmodal-field">
              <label className="form-label">Title *</label>
              <input
                className="form-input"
                name="title"
                value={form.title}
                onChange={onChange}
                required
                disabled={saving}
                placeholder="e.g. HTML Basics Quiz"
              />
            </div>

            <div className="pmodal-field">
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

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Type *</label>
                <select
                  className="form-input"
                  name="assessment_type"
                  value={form.assessment_type}
                  onChange={onChange}
                  disabled={saving}
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="pmodal-field">
                <label className="form-label">Total marks *</label>
                <input
                  className="form-input"
                  type="number"
                  name="total_marks"
                  min="1"
                  value={form.total_marks}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Pass mark *</label>
                <input
                  className="form-input"
                  type="number"
                  name="pass_mark"
                  min="0"
                  max={form.total_marks}
                  value={form.pass_mark}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
              <div className="pmodal-field">
                <label className="form-label">Duration (min)</label>
                <input
                  className="form-input"
                  type="number"
                  name="duration_minutes"
                  min="1"
                  value={form.duration_minutes}
                  onChange={onChange}
                  disabled={saving}
                  placeholder="Unlimited"
                />
              </div>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Max attempts</label>
              <input
                className="form-input"
                type="number"
                name="max_attempts"
                min="1"
                value={form.max_attempts}
                onChange={onChange}
                disabled={saving}
                placeholder="Unlimited"
              />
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
              {saving ? "Creating…" : "Create assessment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
