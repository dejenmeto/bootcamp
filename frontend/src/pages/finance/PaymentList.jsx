import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { financeService } from "../../services/finance.service.js";
import RecordPaymentModal from "./RecordPaymentModal.jsx";
import RequestRefundModal from "./RequestRefundModal.jsx";
import "./Finance.css";

function formatMoney(amount, currency = "ETB") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export default function PaymentList() {
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [method, setMethod] = useState("");
  const [showRecordModal, setShowRecordModal] = useState(false);
  const [refundTarget, setRefundTarget] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await financeService.listPayments({
        method: method || undefined,
        limit: 200,
      });
      setPayments(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [method]);

  return (
    <div className="fin-page">
      <div className="fin-container">
        <Link to="/finance" className="fin-back">
          ← Finance
        </Link>

        <header className="fin-header">
          <div>
            <h1 className="fin-title">Payments</h1>
            <p className="fin-subtitle">
              All payments recorded for your programs.
            </p>
          </div>
          <button
            className="fin-btn fin-btn--primary"
            onClick={() => setShowRecordModal(true)}
          >
            + Record payment
          </button>
        </header>

        {success && (
          <div className="fin-alert fin-alert--success">{success}</div>
        )}
        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        <div className="fin-filters">
          <div className="fin-filter-group">
            <label className="fin-filter-label">Method</label>
            <select
              className="form-input"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="">All methods</option>
              <option value="cash">Cash</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="mobile_money">Mobile money</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div />
          <div />
        </div>

        {loading ? (
          <div className="fin-empty">Loading payments…</div>
        ) : payments.length === 0 ? (
          <div className="fin-empty">No payments yet.</div>
        ) : (
          <div className="fin-table-wrap">
            <table className="fin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Student</th>
                  <th>Method</th>
                  <th>External ref</th>
                  <th className="num">Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td
                      style={{
                        fontFamily: "ui-monospace",
                        fontSize: 12,
                        fontWeight: 500,
                      }}
                    >
                      {p.payment_reference}
                    </td>
                    <td>
                      <div>
                        {p.first_name} {p.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {p.user_email}
                      </div>
                    </td>
                    <td style={{ fontSize: 12, textTransform: "capitalize" }}>
                      {p.payment_method.replace("_", " ")}
                    </td>
                    <td
                      style={{
                        fontSize: 11,
                        color: "var(--color-text-muted)",
                        fontFamily: "ui-monospace",
                      }}
                    >
                      {p.external_reference ?? "—"}
                    </td>
                    <td className="num" style={{ fontWeight: 600 }}>
                      {formatMoney(p.amount, p.currency)}
                    </td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(p.payment_date).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`fin-status fin-status--${p.status}`}>
                        {p.status}
                      </span>
                    </td>
                    <td>
                      {p.status === "confirmed" ? (
                        <button
                          className="fin-btn fin-btn--sm"
                          onClick={() => {
                            setRefundTarget(p);
                            setSuccess(null);
                          }}
                          title="Request a refund for this payment"
                        >
                          Refund
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          —
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showRecordModal && (
        <RecordPaymentModal
          onClose={() => setShowRecordModal(false)}
          onSaved={() => {
            setShowRecordModal(false);
            setSuccess("Payment recorded.");
            load();
          }}
        />
      )}

      {refundTarget && (
        <RequestRefundModal
          payment={refundTarget}
          onClose={() => setRefundTarget(null)}
          onSaved={() => {
            setRefundTarget(null);
            setSuccess(
              "Refund requested. Go to Finance → Refunds to approve it.",
            );
            load();
          }}
        />
      )}
    </div>
  );
}
