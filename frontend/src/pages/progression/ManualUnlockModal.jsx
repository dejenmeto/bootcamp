import { useState } from "react";
import { progressionService } from "../../services/progression.service.js";
import "../programs/ProgramModal.css";
import "./Progress.css";

export default function ManualUnlockModal({
  batchId,
  userId,
  phase,
  onClose,
  onSaved,
}) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    if (!reason.trim()) {
      setError("Reason is required");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await progressionService.unlockPhase(
        batchId,
        userId,
        phase.phaseId,
        reason,
      );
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
          <h2 className="pmodal-title">Manually unlock phase</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div
              style={{
                marginBottom: 16,
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 4,
                fontSize: 13,
              }}
            >
              <strong>Phase:</strong> {phase.title} (sequence{" "}
              {phase.sequenceNumber})
            </div>

            <div className="pmodal-field">
              <label className="form-label">Reason *</label>
              <textarea
                className="form-input"
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Why does this student need manual access? (visible in audit trail)"
                disabled={saving}
                required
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
              disabled={saving || !reason.trim()}
            >
              {saving ? "Unlocking…" : "Unlock phase"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
