import { useEffect, useState } from "react";
import { financeService } from "../../services/finance.service.js";
import { userService } from "../../services/user.service.js";
import { programService } from "../../services/program.service.js";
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

function emptyItem() {
  return { description: "", quantity: 1, unit_price: "" };
}

export default function CreateInvoiceModal({ onClose, onSaved }) {
  const [users, setUsers] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [feeStructures, setFeeStructures] = useState([]);

  const [form, setForm] = useState({
    user_id: "",
    program_id: "",
    due_date: "",
    discount_amount: "",
    tax_amount: "",
    notes: "",
  });
  const [items, setItems] = useState([emptyItem()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  // Load users
  useEffect(() => {
    userService
      .list({ limit: 100 })
      .then((res) => setUsers(res?.data ?? []))
      .catch((err) => console.error("[CreateInvoiceModal] users failed:", err));
  }, []);

  // Load programs
  useEffect(() => {
    programService
      .list({ limit: 100 })
      .then((res) => setPrograms(res?.data ?? []))
      .catch((err) =>
        console.error("[CreateInvoiceModal] programs failed:", err),
      );
  }, []);

  // When program is selected, load its fee structures
  useEffect(() => {
    if (!form.program_id) {
      setFeeStructures([]);
      return;
    }
    financeService
      .listFeeStructures(form.program_id)
      .then((list) => setFeeStructures(list ?? []))
      .catch(() => setFeeStructures([]));
  }, [form.program_id]);

  function setField(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  function setItem(idx, k, v) {
    setItems((arr) => arr.map((it, i) => (i === idx ? { ...it, [k]: v } : it)));
  }

  function addItem() {
    setItems((arr) => [...arr, emptyItem()]);
  }

  function removeItem(idx) {
    setItems((arr) => arr.filter((_, i) => i !== idx));
  }

  function applyFeeStructure(fs) {
    if (!fs?.items?.length) return;
    setItems(
      fs.items.map((it) => ({
        description: it.description,
        quantity: 1,
        unit_price: it.amount,
      })),
    );
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (!form.user_id) throw new Error("Select a student");

      const cleanItems = items
        .filter((it) => it.description.trim() && Number(it.unit_price) >= 0)
        .map((it) => ({
          description: it.description.trim(),
          quantity: Number(it.quantity ?? 1),
          unit_price: Number(it.unit_price),
        }));

      if (cleanItems.length === 0) throw new Error("Add at least one item");

      await financeService.createInvoice({
        user_id: form.user_id,
        program_id: form.program_id || null,
        due_date: form.due_date || null,
        discount_amount: Number(form.discount_amount || 0),
        tax_amount: Number(form.tax_amount || 0),
        notes: form.notes || null,
        items: cleanItems,
      });

      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const subtotal = items.reduce(
    (s, i) => s + Number(i.quantity || 0) * Number(i.unit_price || 0),
    0,
  );
  const total =
    subtotal - Number(form.discount_amount || 0) + Number(form.tax_amount || 0);

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div
        className="pmodal-card"
        style={{ maxWidth: 720 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pmodal-header">
          <h2 className="pmodal-title">Create invoice</h2>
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
                value={form.user_id}
                onChange={(e) => setField("user_id", e.target.value)}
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
                <label className="form-label">Program (optional)</label>
                <select
                  className="form-input"
                  value={form.program_id}
                  onChange={(e) => setField("program_id", e.target.value)}
                  disabled={saving}
                >
                  <option value="">— none —</option>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.code})
                    </option>
                  ))}
                </select>
                <div className="fin-hint">
                  Optional — attach this invoice to a program
                </div>
              </div>
              <div className="fin-form-field">
                <label className="form-label">Due date</label>
                <input
                  className="form-input"
                  type="date"
                  value={form.due_date}
                  onChange={(e) => setField("due_date", e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            {feeStructures.length > 0 && (
              <div className="fin-form-field">
                <label className="form-label">Load from fee structure</label>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {feeStructures.map((fs) => (
                    <button
                      key={fs.id}
                      type="button"
                      className="fin-btn fin-btn--sm"
                      onClick={() => applyFeeStructure(fs)}
                      disabled={saving}
                    >
                      {fs.name} — {formatMoney(fs.total_amount, fs.currency)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginTop: 12 }}>
              <label className="form-label">Line items *</label>
              {items.map((it, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    gap: 6,
                    marginBottom: 6,
                    alignItems: "flex-start",
                  }}
                >
                  <input
                    className="form-input"
                    style={{ flex: 1 }}
                    placeholder="Description"
                    value={it.description}
                    onChange={(e) =>
                      setItem(idx, "description", e.target.value)
                    }
                    disabled={saving}
                  />
                  <input
                    className="form-input"
                    style={{ width: 70 }}
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Qty"
                    value={it.quantity}
                    onChange={(e) => setItem(idx, "quantity", e.target.value)}
                    disabled={saving}
                  />
                  <input
                    className="form-input"
                    style={{ width: 120 }}
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Unit price"
                    value={it.unit_price}
                    onChange={(e) => setItem(idx, "unit_price", e.target.value)}
                    disabled={saving}
                  />
                  <button
                    type="button"
                    className="fin-btn fin-btn--sm fin-btn--danger"
                    onClick={() => removeItem(idx)}
                    disabled={saving || items.length <= 1}
                  >
                    ×
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="fin-btn fin-btn--sm"
                onClick={addItem}
                disabled={saving}
              >
                + Add item
              </button>
            </div>

            <div className="fin-form-row" style={{ marginTop: 12 }}>
              <div className="fin-form-field">
                <label className="form-label">Discount</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.discount_amount}
                  onChange={(e) => setField("discount_amount", e.target.value)}
                  disabled={saving}
                />
              </div>
              <div className="fin-form-field">
                <label className="form-label">Tax</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.tax_amount}
                  onChange={(e) => setField("tax_amount", e.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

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

            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 6,
                display: "flex",
                justifyContent: "space-between",
                fontSize: 14,
              }}
            >
              <span>Subtotal</span>
              <span>{formatMoney(subtotal)}</span>
            </div>
            <div
              style={{
                marginTop: 4,
                padding: 12,
                background: "var(--color-primary-soft)",
                borderRadius: 6,
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 700,
                fontSize: 16,
              }}
            >
              <span>Total</span>
              <span>{formatMoney(total)}</span>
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
              disabled={saving || !form.user_id}
            >
              {saving ? "Creating…" : "Create invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
