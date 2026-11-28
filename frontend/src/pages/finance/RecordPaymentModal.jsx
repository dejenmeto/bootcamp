import { useEffect, useState } from "react";
import { financeService } from "../../services/finance.service.js";
import { userService } from "../../services/user.service.js";
import "../programs/ProgramModal.css";
import "./Finance.css";

function formatMoney(amount, currency = "ETB") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export default function RecordPaymentModal({ onClose, onSaved }) {
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [userInvoices, setUserInvoices] = useState([]);
  const [form, setForm] = useState({
    amount: "",
    payment_method: "cash",
    external_reference: "",
    notes: "",
  });
  const [allocations, setAllocations] = useState({}); // { invoiceId: amount }

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    userService
      .list({ limit: 100 })
      .then((res) => {
        console.log("[RecordPaymentModal] users loaded:", res?.data?.length);
        setUsers(res?.data ?? []);
      })
      .catch((err) => {
        console.error("[RecordPaymentModal] failed to load users:", err);
      });
  }, []);

  useEffect(() => {
    if (!selectedUserId) {
      setUserInvoices([]);
      setAllocations({});
      return;
    }
    financeService
      .listInvoices({ userId: selectedUserId, limit: 100 })
      .then((list) => {
        // Only show unpaid invoices
        const unpaid = list.filter(
          (inv) =>
            Number(inv.total_amount) > Number(inv.amount_paid) &&
            !["voided", "paid", "refunded"].includes(inv.status),
        );
        setUserInvoices(unpaid);
        // Auto-suggest allocation to the oldest
        if (unpaid.length > 0) {
          const oldest = unpaid[unpaid.length - 1];
          const outstanding =
            Number(oldest.total_amount) - Number(oldest.amount_paid);
          setAllocations({ [oldest.id]: outstanding });
        } else {
          setAllocations({});
        }
      })
      .catch(() => setUserInvoices([]));
  }, [selectedUserId]);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function setAlloc(invoiceId, value) {
    setAllocations((a) => ({ ...a, [invoiceId]: value }));
  }

  const totalAllocated = Object.values(allocations).reduce(
    (s, v) => s + (Number(v) || 0),
    0,
  );

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (!selectedUserId) throw new Error("Select a student");
      if (Number(form.amount) <= 0) throw new Error("Amount must be positive");

      const allocationList = Object.entries(allocations)
        .filter(([_, v]) => Number(v) > 0)
        .map(([invoice_id, amount]) => ({
          invoice_id,
          amount: Number(amount),
        }));

      if (
        allocationList.length > 0 &&
        totalAllocated > Number(form.amount) + 0.01
      ) {
        throw new Error("Total allocations exceed payment amount");
      }
      if (allocationList.length === 0) {
        const proceed = confirm(
          "This payment won't be allocated to any invoice.\n\n" +
            "The student may have no unpaid invoices. Create one first via 'Finance → Invoices → Create invoice'.\n\n" +
            "Continue anyway?",
        );
        if (!proceed) {
          setSaving(false);
          return;
        }
      }
      await financeService.recordPayment({
        user_id: selectedUserId,
        amount: Number(form.amount),
        payment_method: form.payment_method,
        external_reference: form.external_reference || null,
        notes: form.notes || null,
        allocations: allocationList,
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
        style={{ maxWidth: 640 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pmodal-header">
          <h2 className="pmodal-title">Record payment</h2>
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
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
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

            <div className="fin-form-row">
              <div className="fin-form-field">
                <label className="form-label">Amount *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.amount}
                  onChange={(e) => setField("amount", e.target.value)}
                  required
                  disabled={saving}
                />
              </div>
              <div className="fin-form-field">
                <label className="form-label">Method *</label>
                <select
                  className="form-input"
                  value={form.payment_method}
                  onChange={(e) => setField("payment_method", e.target.value)}
                  disabled={saving}
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="mobile_money">
                    Mobile money (Telebirr / Chapa)
                  </option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="fin-form-field">
              <label className="form-label">External reference</label>
              <input
                className="form-input"
                placeholder="e.g. bank txn number, Telebirr ref"
                value={form.external_reference}
                onChange={(e) => setField("external_reference", e.target.value)}
                disabled={saving}
              />
            </div>

            {userInvoices.length > 0 && (
              <div className="fin-form-field">
                <label className="form-label">Allocate to invoices</label>
                <div className="fin-allocations">
                  {userInvoices.map((inv) => {
                    const outstanding =
                      Number(inv.total_amount) - Number(inv.amount_paid);
                    return (
                      <div key={inv.id} className="fin-allocation-row">
                        <div style={{ flex: 1 }}>
                          <div
                            style={{ fontFamily: "ui-monospace", fontSize: 12 }}
                          >
                            {inv.invoice_number}
                          </div>
                          <div
                            style={{
                              fontSize: 11,
                              color: "var(--color-text-muted)",
                            }}
                          >
                            Outstanding:{" "}
                            {formatMoney(outstanding, inv.currency)}
                          </div>
                        </div>
                        <input
                          type="number"
                          className="fin-allocation-input"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          value={allocations[inv.id] ?? ""}
                          onChange={(e) => setAlloc(inv.id, e.target.value)}
                          disabled={saving}
                        />
                      </div>
                    );
                  })}
                  <div
                    style={{
                      marginTop: 8,
                      fontSize: 12,
                      color: "var(--color-text-muted)",
                      textAlign: "right",
                    }}
                  >
                    Allocated: {formatMoney(totalAllocated)} /{" "}
                    {formatMoney(form.amount || 0)}
                  </div>
                </div>
              </div>
            )}

            <div className="fin-form-field">
              <label className="form-label">Notes</label>
              <textarea
                className="form-input"
                rows={2}
                value={form.notes}
                onChange={(e) => setField("notes", e.target.value)}
                disabled={saving}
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
              {saving ? "Recording…" : "Record payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
