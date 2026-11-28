import { useEffect, useState } from "react";
import {
  programService,
  categoryService,
} from "../../services/program.service.js";
import { curriculumService } from "../../services/curriculum.service.js";
import { batchService } from "../../services/batch.service.js";
import "../programs/ProgramModal.css";
import "./BatchModal.css";

const DELIVERY_MODES = [
  { value: "online", label: "Online" },
  { value: "in_person", label: "In-person" },
  { value: "hybrid", label: "Hybrid" },
  { value: "self_paced", label: "Self-paced" },
];

export default function BatchFormModal({ batch, onClose, onSaved }) {
  const editing = !!batch;
  const currentYear = new Date().getFullYear();

  const [programs, setPrograms] = useState([]);
  const [versions, setVersions] = useState([]);
  const [form, setForm] = useState({
    program_id: "",
    curriculum_version_id: "",
    name: "",
    batch_code: "",
    batch_year: currentYear,
    start_date: "",
    end_date: "",
    enrollment_limit: "",
    delivery_mode: "hybrid",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Load programs once
  useEffect(() => {
    programService
      .list({ limit: 100 })
      .then((r) => setPrograms(r.data))
      .catch(() => {});
  }, []);

  // Pre-fill when editing
  useEffect(() => {
    if (batch) {
      setForm({
        program_id: batch.program_id,
        curriculum_version_id: batch.curriculum_version_id,
        name: batch.name,
        batch_code: batch.batch_code,
        batch_year: batch.batch_year,
        start_date: batch.start_date?.slice(0, 10) ?? "",
        end_date: batch.end_date?.slice(0, 10) ?? "",
        enrollment_limit: batch.enrollment_limit ?? "",
        delivery_mode: batch.delivery_mode,
      });
    }
  }, [batch]);

  // Load versions when program changes
  useEffect(() => {
    if (!form.program_id) {
      setVersions([]);
      return;
    }
    curriculumService
      .listVersions(form.program_id)
      .then((list) => {
        // only allow published versions to be attached to batches
        const published = list.filter((v) => v.status === "published");
        setVersions(published);
      })
      .catch(() => setVersions([]));
  }, [form.program_id]);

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
        program_id: form.program_id,
        curriculum_version_id: form.curriculum_version_id,
        name: form.name.trim(),
        batch_code: form.batch_code.trim(),
        batch_year: Number(form.batch_year),
        start_date: form.start_date,
        end_date: form.end_date || null,
        enrollment_limit:
          form.enrollment_limit === "" ? null : Number(form.enrollment_limit),
        delivery_mode: form.delivery_mode,
      };
      const saved = editing
        ? await batchService.update(batch.id, payload)
        : await batchService.create(payload);
      onSaved(saved);
    } catch (err) {
      setError(err.message ?? "Failed to save batch");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">
            {editing ? `Edit ${batch.name}` : "Create batch"}
          </h2>
          <button className="pmodal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="pmodal-field">
              <label className="form-label">Program *</label>
              <select
                className="form-input"
                name="program_id"
                value={form.program_id}
                onChange={onChange}
                required
                disabled={saving || editing}
              >
                <option value="">Select a program…</option>
                {programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Curriculum version *</label>
              <select
                className="form-input"
                name="curriculum_version_id"
                value={form.curriculum_version_id}
                onChange={onChange}
                required
                disabled={saving || editing || !form.program_id}
              >
                <option value="">Select a published version…</option>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    v{v.version_number} · {v.title}
                  </option>
                ))}
              </select>
              {form.program_id && versions.length === 0 && (
                <div className="batch-form-info">
                  No published curriculum versions for this program. Publish one
                  first.
                </div>
              )}
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Batch name *</label>
                <input
                  className="form-input"
                  name="name"
                  value={form.name}
                  onChange={onChange}
                  required
                  disabled={saving}
                  placeholder="e.g. Fullstack Cohort 2026-A"
                />
              </div>
              <div className="pmodal-field">
                <label className="form-label">Batch code *</label>
                <input
                  className="form-input"
                  name="batch_code"
                  value={form.batch_code}
                  onChange={onChange}
                  required
                  pattern="[A-Za-z0-9_\-]+"
                  disabled={saving}
                  placeholder="e.g. fs-2026-a"
                />
                <div className="batch-form-info">Letters, numbers, - or _</div>
              </div>
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Year *</label>
                <input
                  className="form-input"
                  type="number"
                  name="batch_year"
                  value={form.batch_year}
                  onChange={onChange}
                  required
                  min="2000"
                  max="2100"
                  disabled={saving}
                />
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
            </div>

            <div className="pmodal-row pmodal-row--two">
              <div className="pmodal-field">
                <label className="form-label">Start date *</label>
                <input
                  className="form-input"
                  type="date"
                  name="start_date"
                  value={form.start_date}
                  onChange={onChange}
                  required
                  disabled={saving}
                />
              </div>
              <div className="pmodal-field">
                <label className="form-label">End date</label>
                <input
                  className="form-input"
                  type="date"
                  name="end_date"
                  value={form.end_date}
                  onChange={onChange}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Enrollment limit</label>
              <input
                className="form-input"
                type="number"
                name="enrollment_limit"
                value={form.enrollment_limit}
                onChange={onChange}
                min="1"
                max="10000"
                disabled={saving}
                placeholder="Optional"
              />
              <div className="batch-form-info">Leave blank for unlimited</div>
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
              {saving ? "Saving…" : editing ? "Save changes" : "Create batch"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
