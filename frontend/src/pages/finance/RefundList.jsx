import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { financeService } from "../../services/finance.service.js";
import "./Finance.css";

const STATUS_OPTIONS = [
  "",
  "requested",
  "approved",
  "rejected",
  "processed",
  "cancelled",
];

function formatMoney(amount, currency = "ETB") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export default function RefundList() {
  const [refunds, setRefunds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [status, setStatus] = useState("");
  const [updating, setUpdating] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await financeService.listRefunds({
        status: status || undefined,
        limit: 200,
      });
      setRefunds(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function changeStatus(id, newStatus) {
    if (!confirm(`Mark refund as "${newStatus}"?`)) return;
    setUpdating(id);
    setError(null);
    setSuccess(null);
    try {
      await financeService.updateRefundStatus(id, newStatus);
      setSuccess(`Refund marked as ${newStatus}.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdating(null);
    }
  }

  return (
    <div className="fin-page">
      <div className="fin-container">
        <Link to="/finance" className="fin-back">
          ← Finance
        </Link>

        <header className="fin-header">
          <div>
            <h1 className="fin-title">Refunds</h1>
            <p className="fin-subtitle">Approve and process student refunds.</p>
          </div>
        </header>

        {success && (
          <div className="fin-alert fin-alert--success">{success}</div>
        )}
        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        <div className="fin-filters">
          <div className="fin-filter-group">
            <label className="fin-filter-label">Status</label>
            <select
              className="form-input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s.charAt(0).toUpperCase() + s.slice(1) : "All statuses"}
                </option>
              ))}
            </select>
          </div>
          <div />
          <div />
        </div>

        {loading ? (
          <div className="fin-empty">Loading refunds…</div>
        ) : refunds.length === 0 ? (
          <div className="fin-empty">No refunds match your filters.</div>
        ) : (
          <div className="fin-table-wrap">
            <table className="fin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Student</th>
                  <th>Payment</th>
                  <th>Reason</th>
                  <th className="num">Amount</th>
                  <th>Requested</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {refunds.map((r) => (
                  <tr key={r.id}>
                    <td
                      style={{
                        fontFamily: "ui-monospace",
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    >
                      {r.refund_reference}
                    </td>
                    <td style={{ fontSize: 12 }}>{r.requester_email ?? "—"}</td>
                    <td
                      style={{
                        fontFamily: "ui-monospace",
                        fontSize: 11,
                        color: "var(--color-text-muted)",
                      }}
                    >
                      {r.payment_reference}
                    </td>
                    <td style={{ fontSize: 12, maxWidth: 200 }}>
                      {r.reason?.slice(0, 60)}
                      {r.reason?.length > 60 ? "…" : ""}
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {formatMoney(r.amount, "ETB")}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`fin-status fin-status--${r.status}`}>
                        {r.status}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{ display: "flex", gap: 4, flexWrap: "wrap" }}
                      >
                        {r.status === "requested" && (
                          <>
                            <button
                              className="fin-btn fin-btn--sm fin-btn--primary"
                              onClick={() => changeStatus(r.id, "approved")}
                              disabled={updating === r.id}
                            >
                              Approve
                            </button>
                            <button
                              className="fin-btn fin-btn--sm fin-btn--danger"
                              onClick={() => changeStatus(r.id, "rejected")}
                              disabled={updating === r.id}
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {r.status === "approved" && (
                          <button
                            className="fin-btn fin-btn--sm fin-btn--primary"
                            onClick={() => changeStatus(r.id, "processed")}
                            disabled={updating === r.id}
                          >
                            Mark processed
                          </button>
                        )}
                        {["processed", "rejected", "cancelled"].includes(
                          r.status,
                        ) && (
                          <span
                            style={{
                              fontSize: 11,
                              color: "var(--color-text-muted)",
                            }}
                          >
                            {r.processed_at
                              ? `Processed ${new Date(r.processed_at).toLocaleDateString()}`
                              : "Done"}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
