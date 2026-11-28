import { useState } from "react";
import { financeService } from "../../services/finance.service.js";
import "../programs/ProgramModal.css";
import "./Finance.css";

export default function RequestRefundModal({ payment, onClose, onSaved }) {
  const [form, setForm] = useState({
    amount: payment.amount,
    reason: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (Number(form.amount) <= 0) throw new Error("Amount must be positive");
      if (Number(form.amount) > Number(payment.amount)) {
        throw new Error("Refund cannot exceed payment amount");
      }
      if (!form.reason.trim()) throw new Error("Reason is required");

      await financeService.requestRefund({
        payment_id: payment.id,
        amount: Number(form.amount),
        reason: form.reason.trim(),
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
      <div
        className="pmodal-card"
        style={{ maxWidth: 500 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pmodal-header">
          <h2 className="pmodal-title">Request refund</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="pmodal-body">
            {error && <div className="pmodal-error">{error}</div>}

            <div
              style={{
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 6,
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              <div>
                <strong>Payment:</strong> {payment.payment_reference}
              </div>
              <div>
                <strong>Amount paid:</strong>{" "}
                {Number(payment.amount).toLocaleString()} {payment.currency}
              </div>
              <div>
                <strong>Method:</strong>{" "}
                {payment.payment_method?.replace("_", " ")}
              </div>
            </div>

            <div className="fin-form-field">
              <label className="form-label">Refund amount *</label>
              <input
                className="form-input"
                type="number"
                min="0.01"
                max={payment.amount}
                step="0.01"
                value={form.amount}
                onChange={(e) => setField("amount", e.target.value)}
                required
                disabled={saving}
              />
            </div>

            <div className="fin-form-field">
              <label className="form-label">Reason *</label>
              <textarea
                className="form-input"
                rows={3}
                value={form.reason}
                onChange={(e) => setField("reason", e.target.value)}
                required
                disabled={saving}
                placeholder="Why is this refund being requested?"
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
              {saving ? "Requesting…" : "Request refund"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
