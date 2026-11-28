import { useEffect, useState } from "react";
import { curriculumService } from "../../services/curriculum.service.js";
import "../programs/ProgramModal.css";

const CONFIG = {
  phase: {
    label: "Phase",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 200 },
      { key: "description", label: "Description", type: "textarea" },
      {
        key: "sequence_number",
        label: "Order",
        type: "number",
        required: true,
        min: 1,
        max: 100,
      },
    ],
    create: (versionId, payload) =>
      curriculumService.createPhase(versionId, payload),
    update: (versionId, id, payload) =>
      curriculumService.updatePhase(versionId, id, payload),
  },
  week: {
    label: "Week",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 200 },
      { key: "description", label: "Description", type: "textarea" },
      {
        key: "sequence_number",
        label: "Order",
        type: "number",
        required: true,
        min: 1,
        max: 200,
      },
    ],
    create: (parentId, payload) =>
      curriculumService.createWeek(parentId, payload),
    update: (parentId, id, payload) =>
      curriculumService.updateWeek(parentId, id, payload),
  },
  session: {
    label: "Session",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 200 },
      { key: "description", label: "Description", type: "textarea" },
      {
        key: "sequence_number",
        label: "Order",
        type: "number",
        required: true,
        min: 1,
        max: 200,
      },
      {
        key: "estimated_minutes",
        label: "Duration (minutes)",
        type: "number",
        min: 1,
        max: 1000,
      },
      {
        key: "delivery_type",
        label: "Delivery",
        type: "select",
        options: [
          { value: "self_paced", label: "Self-paced" },
          { value: "instructor_led", label: "Instructor-led" },
          { value: "live", label: "Live" },
          { value: "hybrid", label: "Hybrid" },
        ],
      },
    ],
    create: (weekId, payload) =>
      curriculumService.createSession(weekId, payload),
    update: (weekId, id, payload) =>
      curriculumService.updateSession(weekId, id, payload),
  },
  lesson: {
    label: "Lesson",
    fields: [
      { key: "title", label: "Title", type: "text", required: true, max: 200 },
      { key: "description", label: "Description", type: "textarea" },
      { key: "content", label: "Content", type: "textarea" },
      {
        key: "sequence_number",
        label: "Order",
        type: "number",
        required: true,
        min: 1,
        max: 200,
      },
      {
        key: "estimated_minutes",
        label: "Duration (minutes)",
        type: "number",
        min: 1,
        max: 1000,
      },
    ],
    create: (sessionId, payload) =>
      curriculumService.createLesson(sessionId, payload),
    update: (sessionId, id, payload) =>
      curriculumService.updateLesson(sessionId, id, payload),
  },
};

function initialForm(node, fields) {
  const f = {};
  for (const field of fields) {
    if (node && node[field.key] !== undefined && node[field.key] !== null) {
      f[field.key] = node[field.key];
    } else if (field.type === "number") {
      f[field.key] = "";
    } else if (field.type === "select") {
      f[field.key] = field.options?.[0]?.value ?? "";
    } else {
      f[field.key] = "";
    }
  }
  return f;
}

export default function NodeModal({ type, parentId, node, onClose, onSaved }) {
  const config = CONFIG[type];
  const editing = !!node;
  const [form, setForm] = useState(() => initialForm(node, config.fields));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {};
      for (const field of config.fields) {
        const raw = form[field.key];
        if (field.type === "number") {
          payload[field.key] = raw === "" ? null : Number(raw);
        } else if (field.type === "textarea") {
          payload[field.key] = raw === "" ? null : raw;
        } else {
          payload[field.key] = raw;
        }
      }
      const saved = editing
        ? await config.update(parentId, node.id, payload)
        : await config.create(parentId, payload);
      onSaved(saved);
    } catch (err) {
      setError(err.message ?? `Failed to save ${config.label}`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">
            {editing ? `Edit ${config.label}` : `New ${config.label}`}
          </h2>
          <button className="pmodal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}
            {config.fields.map((field) => (
              <div key={field.key} className="pmodal-field">
                <label className="form-label">
                  {field.label}
                  {field.required && " *"}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    className="form-input"
                    name={field.key}
                    rows={field.key === "content" ? 6 : 3}
                    value={form[field.key] ?? ""}
                    onChange={onChange}
                    disabled={saving}
                  />
                ) : field.type === "select" ? (
                  <select
                    className="form-input"
                    name={field.key}
                    value={form[field.key] ?? ""}
                    onChange={onChange}
                    disabled={saving}
                  >
                    {field.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    className="form-input"
                    type={field.type}
                    name={field.key}
                    value={form[field.key] ?? ""}
                    onChange={onChange}
                    required={field.required}
                    min={field.min}
                    max={field.max}
                    disabled={saving}
                  />
                )}
              </div>
            ))}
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
              {saving
                ? "Saving…"
                : editing
                  ? "Save changes"
                  : `Create ${config.label}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
