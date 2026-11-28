import { useEffect, useState } from "react";
import {
  programService,
  categoryService,
} from "../../services/program.service.js";
import "./ProgramModal.css";

const DELIVERY_MODES = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "In-person" },
  { value: "hybrid", label: "Hybrid" },
  { value: "self_paced", label: "Self-paced" },
];

const EMPTY = {
  name: "",
  code: "",
  description: "",
  objectives: "",
  duration_weeks: "",
  delivery_mode: "hybrid",
  categoryIds: [],
};

export default function ProgramFormModal({ program, onClose, onSaved }) {
  const editing = !!program;
  const [form, setForm] = useState(EMPTY);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    categoryService
      .list()
      .then(setCategories)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (program) {
      setForm({
        name: program.name ?? "",
        code: program.code ?? "",
        description: program.description ?? "",
        objectives: program.objectives ?? "",
        duration_weeks: program.duration_weeks ?? "",
        delivery_mode: program.delivery_mode ?? "hybrid",
        categoryIds: program.categories?.map((c) => c.id) ?? [],
      });
    }
  }, [program]);

  function onChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  function toggleCategory(id) {
    setForm((f) => ({
      ...f,
      categoryIds: f.categoryIds.includes(id)
        ? f.categoryIds.filter((c) => c !== id)
        : [...f.categoryIds, id],
    }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim(),
        description: form.description.trim() || null,
        objectives: form.objectives.trim() || null,
        duration_weeks:
          form.duration_weeks === "" ? null : Number(form.duration_weeks),
        delivery_mode: form.delivery_mode,
        categoryIds: form.categoryIds,
      };
      const saved = editing
        ? await programService.update(program.id, payload)
        : await programService.create(payload);
      onSaved(saved);
    } catch (err) {
      setError(err.message ?? "Failed to save program");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">
            {editing ? `Edit ${program.name}` : "Create program"}
          </h2>
          <button className="pmodal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="pmodal-field">
              <label className="form-label">Program name</label>
              <input
                className="form-input"
                name="name"
                value={form.name}
                onChange={onChange}
                required
                disabled={saving}
              />
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Code</label>
                <input
                  className="form-input"
                  name="code"
                  value={form.code}
                  onChange={onChange}
                  required
                  pattern="[A-Za-z0-9_\-]+"
                  disabled={saving}
                />
                <span className="pmodal-hint">
                  Letters, numbers, - or _. Unique.
                </span>
              </div>
              <div className="pmodal-field">
                <label className="form-label">Duration (weeks)</label>
                <input
                  className="form-input"
                  type="number"
                  name="duration_weeks"
                  value={form.duration_weeks}
                  onChange={onChange}
                  min="1"
                  max="520"
                  disabled={saving}
                />
              </div>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Delivery mode</label>
              <select
                className="form-input"
                name="delivery_mode"
                value={form.delivery_mode}
                onChange={onChange}
                disabled={saving}
              >
                {DELIVERY_MODES.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Description</label>
              <textarea
                className="form-input"
                name="description"
                rows={3}
                value={form.description}
                onChange={onChange}
                disabled={saving}
              />
            </div>

            <div className="pmodal-field">
              <label className="form-label">Objectives</label>
              <textarea
                className="form-input"
                name="objectives"
                rows={3}
                value={form.objectives}
                onChange={onChange}
                disabled={saving}
              />
            </div>

            <div className="pmodal-field">
              <label className="form-label">Categories</label>
              {categories.length === 0 ? (
                <span className="pmodal-hint">
                  No categories yet — create them from the Categories panel.
                </span>
              ) : (
                <div className="pmodal-categories">
                  {categories.map((c) => {
                    const active = form.categoryIds.includes(c.id);
                    return (
                      <button
                        type="button"
                        key={c.id}
                        className={`pmodal-category-chip${active ? " pmodal-category-chip--active" : ""}`}
                        onClick={() => toggleCategory(c.id)}
                        disabled={saving}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
              )}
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
              {saving ? "Saving…" : editing ? "Save changes" : "Create program"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
