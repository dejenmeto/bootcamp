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

export default function AssessmentEditModal({ assessment, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: assessment.title ?? "",
    description: assessment.description ?? "",
    instructions: assessment.instructions ?? "",
    duration_minutes: assessment.duration_minutes ?? "",
    max_attempts: assessment.max_attempts ?? "",
    total_marks: Number(assessment.total_marks),
    pass_mark: Number(assessment.pass_mark),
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
        instructions: form.instructions.trim() || null,
        duration_minutes:
          form.duration_minutes === "" ? null : Number(form.duration_minutes),
        max_attempts:
          form.max_attempts === "" ? null : Number(form.max_attempts),
        total_marks: Number(form.total_marks),
        pass_mark: Number(form.pass_mark),
      };

      if (payload.pass_mark > payload.total_marks) {
        throw new Error("Pass mark cannot exceed total marks");
      }

      await assessmentService.update(assessment.id, payload);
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
          <h2 className="pmodal-title">Edit assessment</h2>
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

            <div className="pmodal-field">
              <label className="form-label">
                Instructions (shown to students before they start)
              </label>
              <textarea
                className="form-input"
                name="instructions"
                rows={3}
                value={form.instructions}
                onChange={onChange}
                disabled={saving}
                placeholder="e.g. Answer all questions. You have 30 minutes."
              />
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Type *</label>
                <select
                  className="form-input"
                  name="assessment_type"
                  value={assessment.assessment_type}
                  disabled
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--color-text-muted)",
                    marginTop: 4,
                  }}
                >
                  Type cannot be changed after creation
                </div>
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
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
