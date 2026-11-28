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

export default function FinanceDashboard() {
  const [summary, setSummary] = useState(null);
  const [recentInvoices, setRecentInvoices] = useState([]);
  const [recentPayments, setRecentPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, inv, pay] = await Promise.all([
          financeService.financialSummary(),
          financeService.listInvoices({ limit: 5 }),
          financeService.listPayments({ limit: 5 }),
        ]);
        setSummary(s);
        setRecentInvoices(inv);
        setRecentPayments(pay);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="fin-page">
        <div className="fin-container">
          <div className="fin-empty">Loading finance dashboard…</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fin-page">
      <div className="fin-container">
        <header className="fin-header">
          <div>
            <h1 className="fin-title">Finance</h1>
            <p className="fin-subtitle">
              Revenue, invoices, payments, and outstanding balances.
            </p>
          </div>
        </header>

        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        <div className="fin-kpis">
          <div className="fin-kpi">
            <div className="fin-kpi-label">Total income</div>
            <div className="fin-kpi-value">
              {formatMoney(summary?.total_income ?? 0)}
            </div>
            <div className="fin-kpi-sub">Last 30 days</div>
          </div>
          <div className="fin-kpi">
            <div className="fin-kpi-label">Refunds</div>
            <div className="fin-kpi-value fin-kpi-value--danger">
              {formatMoney(summary?.total_refunds ?? 0)}
            </div>
            <div className="fin-kpi-sub">Processed</div>
          </div>
          <div className="fin-kpi">
            <div className="fin-kpi-label">Net revenue</div>
            <div className="fin-kpi-value fin-kpi-value--success">
              {formatMoney(summary?.net_revenue ?? 0)}
            </div>
            <div className="fin-kpi-sub">Income − refunds</div>
          </div>
          <div className="fin-kpi">
            <div className="fin-kpi-label">Outstanding</div>
            <div
              className={`fin-kpi-value ${(summary?.outstanding_balance ?? 0) > 0 ? "fin-kpi-value--danger" : ""}`}
            >
              {formatMoney(summary?.outstanding_balance ?? 0)}
            </div>
            <div className="fin-kpi-sub">Unpaid invoices</div>
          </div>
        </div>

        <div className="fin-actions">
          <Link to="/finance/invoices" className="fin-btn">
            All invoices →
          </Link>
          <Link to="/finance/payments" className="fin-btn">
            All payments →
          </Link>
          <Link to="/finance/refunds" className="fin-btn">
            Refunds →
          </Link>
          <Link to="/finance/reports" className="fin-btn">
            Reports →
          </Link>
        </div>

        {/* Recent invoices */}
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
          Recent invoices
        </h2>
        {recentInvoices.length === 0 ? (
          <div className="fin-empty" style={{ marginBottom: 24 }}>
            No invoices yet.
          </div>
        ) : (
          <div className="fin-table-wrap" style={{ marginBottom: 24 }}>
            <table className="fin-table fin-table-clickable">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Student</th>
                  <th>Program</th>
                  <th className="num">Total</th>
                  <th className="num">Paid</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() =>
                      window.location.assign(`/finance/invoices/${inv.id}`)
                    }
                  >
                    <td>
                      <div style={{ fontFamily: "ui-monospace", fontSize: 12 }}>
                        {inv.invoice_number}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {new Date(inv.issue_date).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      {inv.first_name} {inv.last_name}
                    </td>
                    <td>{inv.program_name ?? "—"}</td>
                    <td className="num">
                      {formatMoney(inv.total_amount, inv.currency)}
                    </td>
                    <td className="num">
                      {formatMoney(inv.amount_paid, inv.currency)}
                    </td>
                    <td>
                      <span className={`fin-status fin-status--${inv.status}`}>
                        {inv.status.replace("_", " ")}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Recent payments */}
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 12 }}>
          Recent payments
        </h2>
        {recentPayments.length === 0 ? (
          <div className="fin-empty">No payments yet.</div>
        ) : (
          <div className="fin-table-wrap">
            <table className="fin-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Student</th>
                  <th>Method</th>
                  <th className="num">Amount</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentPayments.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ fontFamily: "ui-monospace", fontSize: 12 }}>
                        {p.payment_reference}
                      </div>
                    </td>
                    <td>
                      {p.first_name} {p.last_name}
                    </td>
                    <td style={{ fontSize: 12, textTransform: "capitalize" }}>
                      {p.payment_method.replace("_", " ")}
                    </td>
                    <td className="num">{formatMoney(p.amount, p.currency)}</td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(p.payment_date).toLocaleDateString()}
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
        )}
      </div>
    </div>
  );
}
