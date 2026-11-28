import { useEffect, useState } from "react";
import { financeService } from "../../services/finance.service.js";
import "../programs/ProgramModal.css";
import "./Finance.css";

function emptyItem() {
  return { description: "", amount: "" };
}

export default function FeeStructureModal({
  programId,
  programName,
  onClose,
  onSaved,
}) {
  const [feeStructures, setFeeStructures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    currency: "ETB",
    effective_from: "",
    effective_to: "",
  });
  const [items, setItems] = useState([emptyItem()]);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const list = await financeService.listFeeStructures(programId);
      setFeeStructures(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [programId]);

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

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const cleanItems = items
        .filter((it) => it.description.trim() && Number(it.amount) >= 0)
        .map((it) => ({
          description: it.description.trim(),
          amount: Number(it.amount),
        }));

      if (cleanItems.length === 0) throw new Error("Add at least one item");

      const total = cleanItems.reduce((s, i) => s + i.amount, 0);

      await financeService.createFeeStructure(programId, {
        name: form.name.trim(),
        description: form.description.trim() || null,
        currency: form.currency,
        total_amount: total,
        effective_from: form.effective_from || null,
        effective_to: form.effective_to || null,
        items: cleanItems,
      });

      setShowForm(false);
      setItems([emptyItem()]);
      setForm({
        name: "",
        description: "",
        currency: "ETB",
        effective_from: "",
        effective_to: "",
      });
      await load();
      onSaved?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function removeFs(fs) {
    if (!confirm(`Delete fee structure "${fs.name}"?`)) return;
    try {
      await financeService.deleteFeeStructure(fs.id);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  const total = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div
        className="pmodal-card"
        style={{ maxWidth: 720 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pmodal-header">
          <h2 className="pmodal-title">Fee structures — {programName}</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="pmodal-body">
          {error && <div className="pmodal-error">{error}</div>}

          {loading ? (
            <div className="fin-empty">Loading…</div>
          ) : (
            <>
              {feeStructures.length === 0 && !showForm ? (
                <div className="fin-empty" style={{ marginBottom: 16 }}>
                  No fee structure set. Students won't be invoiced
                  automatically.
                </div>
              ) : (
                <div style={{ marginBottom: 16 }}>
                  {feeStructures.map((fs) => (
                    <div
                      key={fs.id}
                      style={{
                        padding: 12,
                        background: "var(--color-bg)",
                        borderRadius: 6,
                        marginBottom: 8,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600 }}>{fs.name}</div>
                        <div
                          style={{
                            fontSize: 12,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {fs.currency}{" "}
                          {Number(fs.total_amount).toLocaleString()} ·{" "}
                          {fs.item_count} items
                        </div>
                      </div>
                      <button
                        className="fin-btn fin-btn--sm fin-btn--danger"
                        onClick={() => removeFs(fs)}
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {!showForm ? (
                <button
                  className="fin-btn fin-btn--primary"
                  onClick={() => setShowForm(true)}
                >
                  + New fee structure
                </button>
              ) : (
                <form onSubmit={submit}>
                  <div className="fin-form-field">
                    <label className="form-label">Name *</label>
                    <input
                      className="form-input"
                      value={form.name}
                      onChange={(e) => setField("name", e.target.value)}
                      required
                      disabled={saving}
                      placeholder="e.g. Full Program Fee (2026)"
                    />
                  </div>

                  <div className="fin-form-row">
                    <div className="fin-form-field">
                      <label className="form-label">Currency</label>
                      <input
                        className="form-input"
                        value={form.currency}
                        onChange={(e) =>
                          setField("currency", e.target.value.toUpperCase())
                        }
                        maxLength={3}
                        disabled={saving}
                      />
                    </div>
                    <div className="fin-form-field">
                      <label className="form-label">Total (calculated)</label>
                      <input
                        className="form-input"
                        value={`${form.currency} ${total.toLocaleString()}`}
                        readOnly
                        disabled
                      />
                    </div>
                  </div>

                  <div style={{ marginTop: 12 }}>
                    <label className="form-label">Line items *</label>
                    {items.map((it, idx) => (
                      <div
                        key={idx}
                        style={{ display: "flex", gap: 8, marginBottom: 6 }}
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
                          style={{ width: 140 }}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Amount"
                          value={it.amount}
                          onChange={(e) =>
                            setItem(idx, "amount", e.target.value)
                          }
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
                      style={{ marginTop: 4 }}
                    >
                      + Add item
                    </button>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      gap: 8,
                      justifyContent: "flex-end",
                      marginTop: 16,
                    }}
                  >
                    <button
                      type="button"
                      className="pmodal-btn"
                      onClick={() => setShowForm(false)}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="pmodal-btn pmodal-btn--primary"
                      disabled={saving}
                    >
                      {saving ? "Saving…" : "Create fee structure"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
