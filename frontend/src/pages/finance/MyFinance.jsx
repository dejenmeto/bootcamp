import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { financeService } from "../../services/finance.service.js";
import "./Finance.css";

function formatMoney(amount, currency = "ETB") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

const TABS = [
  { id: "invoices", label: "My invoices" },
  { id: "payments", label: "My payments" },
  { id: "statement", label: "Statement" },
];

export default function MyFinance() {
  const [tab, setTab] = useState("invoices");
  const [invoices, setInvoices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [statement, setStatement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [inv, pay, stmt] = await Promise.all([
          financeService.myInvoices(),
          financeService.myPayments(),
          financeService.myStatement(),
        ]);
        setInvoices(inv);
        setPayments(pay);
        setStatement(stmt);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const totalOutstanding = invoices.reduce(
    (s, i) => s + Math.max(0, Number(i.total_amount) - Number(i.amount_paid)),
    0,
  );

  return (
    <div className="fin-page">
      <div className="fin-container">
        <header className="fin-header">
          <div>
            <h1 className="fin-title">My finances</h1>
            <p className="fin-subtitle">
              Your invoices, payments, and account statement.
            </p>
          </div>
        </header>

        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        {!loading && (
          <div className="fin-kpis">
            <div className="fin-kpi">
              <div className="fin-kpi-label">Invoices</div>
              <div className="fin-kpi-value">{invoices.length}</div>
            </div>
            <div className="fin-kpi">
              <div className="fin-kpi-label">Payments made</div>
              <div className="fin-kpi-value">
                {formatMoney(
                  payments.reduce((s, p) => s + Number(p.amount), 0),
                )}
              </div>
            </div>
            <div className="fin-kpi">
              <div className="fin-kpi-label">Outstanding balance</div>
              <div
                className={`fin-kpi-value ${totalOutstanding > 0 ? "fin-kpi-value--danger" : "fin-kpi-value--success"}`}
              >
                {formatMoney(totalOutstanding)}
              </div>
            </div>
            <div className="fin-kpi">
              <div className="fin-kpi-label">Status</div>
              <div className="fin-kpi-value" style={{ fontSize: 18 }}>
                {totalOutstanding === 0 ? "✓ Settled" : "Payment due"}
              </div>
            </div>
          </div>
        )}

        <div
          style={{
            display: "flex",
            gap: 2,
            borderBottom: "1px solid var(--color-border)",
            marginBottom: 16,
            marginTop: 24,
          }}
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                padding: "12px 16px",
                border: "none",
                background: "transparent",
                cursor: "pointer",
                fontFamily: "inherit",
                fontSize: 14,
                fontWeight: 500,
                color:
                  tab === t.id
                    ? "var(--color-primary)"
                    : "var(--color-text-muted)",
                borderBottom:
                  tab === t.id
                    ? "2px solid var(--color-primary)"
                    : "2px solid transparent",
                marginBottom: "-1px",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="fin-empty">Loading…</div>
        ) : tab === "invoices" ? (
          invoices.length === 0 ? (
            <div className="fin-empty">You have no invoices yet.</div>
          ) : (
            <div className="fin-table-wrap">
              <table className="fin-table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Issue date</th>
                    <th>Due date</th>
                    <th className="num">Total</th>
                    <th className="num">Paid</th>
                    <th className="num">Outstanding</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => {
                    const outstanding = Math.max(
                      0,
                      Number(inv.total_amount) - Number(inv.amount_paid),
                    );
                    return (
                      <tr key={inv.id}>
                        <td
                          style={{ fontFamily: "ui-monospace", fontSize: 12 }}
                        >
                          {inv.invoice_number}
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {new Date(inv.issue_date).toLocaleDateString()}
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {inv.due_date
                            ? new Date(inv.due_date).toLocaleDateString()
                            : "—"}
                        </td>
                        <td className="num">
                          {formatMoney(inv.total_amount, inv.currency)}
                        </td>
                        <td className="num">
                          {formatMoney(inv.amount_paid, inv.currency)}
                        </td>
                        <td
                          className="num"
                          style={{
                            color:
                              outstanding > 0
                                ? "var(--color-danger)"
                                : "inherit",
                            fontWeight: 600,
                          }}
                        >
                          {formatMoney(outstanding, inv.currency)}
                        </td>
                        <td>
                          <span
                            className={`fin-status fin-status--${inv.status}`}
                          >
                            {inv.status.replace("_", " ")}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : tab === "payments" ? (
          payments.length === 0 ? (
            <div className="fin-empty">You have no payments yet.</div>
          ) : (
            <div className="fin-table-wrap">
              <table className="fin-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th className="num">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontFamily: "ui-monospace", fontSize: 12 }}>
                        {p.payment_reference}
                      </td>
                      <td style={{ textTransform: "capitalize", fontSize: 12 }}>
                        {p.payment_method.replace("_", " ")}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {new Date(p.payment_date).toLocaleDateString()}
                      </td>
                      <td className="num" style={{ fontWeight: 600 }}>
                        {formatMoney(p.amount, p.currency)}
                      </td>
                      <td>
                        <span className={`fin-status fin-status--${p.status}`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="fin-kpi">
            <div className="fin-kpi-label">Account statement</div>
            <div style={{ marginTop: 12, fontSize: 14 }}>
              <div style={{ marginBottom: 16 }}>
                <strong>Total invoiced:</strong>{" "}
                {formatMoney(
                  statement?.invoices?.reduce(
                    (s, i) => s + Number(i.total_amount),
                    0,
                  ) ?? 0,
                )}
              </div>
              <div style={{ marginBottom: 16 }}>
                <strong>Total paid:</strong>{" "}
                {formatMoney(
                  statement?.payments?.reduce(
                    (s, p) => s + Number(p.amount),
                    0,
                  ) ?? 0,
                )}
              </div>
              <div
                style={{
                  paddingTop: 12,
                  borderTop: "1px solid var(--color-border)",
                  fontWeight: 700,
                  fontSize: 18,
                }}
              >
                <strong>Balance:</strong>{" "}
                <span
                  style={{
                    color:
                      totalOutstanding > 0
                        ? "var(--color-danger)"
                        : "var(--color-success)",
                  }}
                >
                  {formatMoney(totalOutstanding)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
