import { useEffect, useState } from "react";
import { assessmentService } from "../../services/assessment.service.js";
import { batchService } from "../../services/batch.service.js";
import "../programs/ProgramModal.css";
import "./Assessments.css";

export default function AssignToBatchesModal({ assessment, onClose, onSaved }) {
  const [batches, setBatches] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [availableFrom, setAvailableFrom] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    try {
      // Load all active batches in this program
      const progBatches = await batchService.list({
        programId: assessment.curriculum_phase_id ? undefined : undefined,
        limit: 100,
      });

      // Load existing assignments
      const existing = await assessmentService.listAssignments(assessment.id);
      setAssignments(existing);

      // Available batches = not already assigned, not archived/cancelled/completed
      const assignedIds = new Set(existing.map((e) => e.batch_id));
      const eligible = progBatches.data.filter(
        (b) =>
          !assignedIds.has(b.id) &&
          !["cancelled", "archived", "completed"].includes(b.status),
      );
      setBatches(eligible);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessment.id]);

  async function assign() {
    if (!selectedBatchId) return;
    setSaving(true);
    setError(null);
    try {
      await assessmentService.assignToBatch(assessment.id, {
        batch_id: selectedBatchId,
        available_from: availableFrom || null,
        due_at: dueAt || null,
      });
      setSelectedBatchId("");
      setAvailableFrom("");
      setDueAt("");
      await load();
      onSaved?.();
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
          <h2 className="pmodal-title">
            Assign "{assessment.title}" to batches
          </h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="pmodal-body">
          {error && <div className="pmodal-error">{error}</div>}

          {loading ? (
            <div className="sa-empty">Loading…</div>
          ) : (
            <>
              <div style={{ marginBottom: 16 }}>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    textTransform: "uppercase",
                    color: "var(--color-text-muted)",
                    marginBottom: 8,
                  }}
                >
                  Currently assigned to ({assignments.length})
                </div>
                {assignments.length === 0 ? (
                  <div
                    style={{ fontSize: 13, color: "var(--color-text-muted)" }}
                  >
                    Not assigned to any batch yet
                  </div>
                ) : (
                  <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                  >
                    {assignments.map((a) => (
                      <div
                        key={a.id}
                        style={{
                          fontSize: 13,
                          padding: "6px 10px",
                          background: "var(--color-bg)",
                          borderRadius: 4,
                        }}
                      >
                        <strong>{a.batch_name}</strong>
                        <span
                          style={{
                            color: "var(--color-text-muted)",
                            marginLeft: 6,
                          }}
                        >
                          ({a.batch_code})
                        </span>
                        {a.due_at && (
                          <span
                            style={{
                              color: "var(--color-text-muted)",
                              marginLeft: 6,
                            }}
                          >
                            · Due {new Date(a.due_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {batches.length > 0 ? (
                <>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      textTransform: "uppercase",
                      color: "var(--color-text-muted)",
                      marginBottom: 8,
                    }}
                  >
                    Assign to a new batch
                  </div>

                  <div className="pmodal-field">
                    <label className="form-label">Batch *</label>
                    <select
                      className="form-input"
                      value={selectedBatchId}
                      onChange={(e) => setSelectedBatchId(e.target.value)}
                      disabled={saving}
                    >
                      <option value="">Select a batch…</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name} ({b.batch_code}) — {b.student_count} students
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="pmodal-row pmodal-row--two">
                    <div className="pmodal-field">
                      <label className="form-label">Available from</label>
                      <input
                        className="form-input"
                        type="datetime-local"
                        value={availableFrom}
                        onChange={(e) => setAvailableFrom(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                    <div className="pmodal-field">
                      <label className="form-label">Due at</label>
                      <input
                        className="form-input"
                        type="datetime-local"
                        value={dueAt}
                        onChange={(e) => setDueAt(e.target.value)}
                        disabled={saving}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    fontSize: 13,
                    color: "var(--color-text-muted)",
                    padding: 12,
                    background: "var(--color-bg)",
                    borderRadius: 4,
                  }}
                >
                  All active batches are already assigned, or no batches exist.
                </div>
              )}
            </>
          )}
        </div>

        <div className="pmodal-footer">
          <button className="pmodal-btn" onClick={onClose} disabled={saving}>
            Close
          </button>
          {batches.length > 0 && (
            <button
              className="pmodal-btn pmodal-btn--primary"
              onClick={assign}
              disabled={saving || !selectedBatchId}
            >
              {saving ? "Assigning…" : "Assign to batch"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
