import { useEffect, useState } from "react";
import { batchService } from "../../services/batch.service.js";
import "../programs/ProgramModal.css";

export default function TransferModal({
  sourceEnrollmentId,
  currentBatchId,
  onClose,
  onTransferred,
}) {
  const [batches, setBatches] = useState([]);
  const [destinationBatchId, setDestinationBatchId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    batchService
      .list({ limit: 100 })
      .then((r) => {
        // Filter out source batch and non-enrollable statuses
        const eligible = r.data.filter(
          (b) =>
            b.id !== currentBatchId &&
            !["cancelled", "archived"].includes(b.status),
        );
        setBatches(eligible);
      })
      .catch(() => {});
  }, [currentBatchId]);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await batchService.transfer({
        source_enrollment_id: sourceEnrollmentId,
        destination_batch_id: destinationBatchId,
        reason: reason || undefined,
      });
      onTransferred();
    } catch (err) {
      setError(err.message ?? "Failed to transfer");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">Transfer student</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div className="pmodal-field">
              <label className="form-label">Destination batch *</label>
              <select
                className="form-input"
                value={destinationBatchId}
                onChange={(e) => setDestinationBatchId(e.target.value)}
                required
                disabled={saving}
              >
                <option value="">Select a batch…</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.batch_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="pmodal-field">
              <label className="form-label">Reason</label>
              <textarea
                className="form-input"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                disabled={saving}
                placeholder="Optional — why is this student being transferred?"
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
              disabled={saving || !destinationBatchId}
            >
              {saving ? "Transferring…" : "Transfer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
