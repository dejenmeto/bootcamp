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

export default function Reports() {
  const [summary, setSummary] = useState(null);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await financeService.financialSummary({
        from: from || undefined,
        to: to || undefined,
      });
      setSummary(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fin-page">
      <div className="fin-container">
        <Link to="/finance" className="fin-back">
          ← Finance
        </Link>

        <header className="fin-header">
          <div>
            <h1 className="fin-title">Reports</h1>
            <p className="fin-subtitle">
              Financial summary, revenue, and outstanding balances.
            </p>
          </div>
        </header>

        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        <div
          className="fin-filters"
          style={{ gridTemplateColumns: "1fr 1fr auto" }}
        >
          <div className="fin-filter-group">
            <label className="fin-filter-label">From</label>
            <input
              className="form-input"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div className="fin-filter-group">
            <label className="fin-filter-label">To</label>
            <input
              className="form-input"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <div>
            <button
              className="fin-btn fin-btn--primary"
              onClick={load}
              disabled={loading}
            >
              {loading ? "Loading…" : "Apply"}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="fin-empty">Loading report…</div>
        ) : summary ? (
          <>
            <div className="fin-kpis">
              <div className="fin-kpi">
                <div className="fin-kpi-label">Total income</div>
                <div className="fin-kpi-value fin-kpi-value--success">
                  {formatMoney(summary.total_income)}
                </div>
                <div className="fin-kpi-sub">All payments received</div>
              </div>
              <div className="fin-kpi">
                <div className="fin-kpi-label">Refunds processed</div>
                <div className="fin-kpi-value fin-kpi-value--danger">
                  {formatMoney(summary.total_refunds)}
                </div>
                <div className="fin-kpi-sub">Money returned to students</div>
              </div>
              <div className="fin-kpi">
                <div className="fin-kpi-label">Net revenue</div>
                <div className="fin-kpi-value">
                  {formatMoney(summary.net_revenue)}
                </div>
                <div className="fin-kpi-sub">Income − refunds</div>
              </div>
              <div className="fin-kpi">
                <div className="fin-kpi-label">Outstanding</div>
                <div
                  className={`fin-kpi-value ${summary.outstanding_balance > 0 ? "fin-kpi-value--danger" : ""}`}
                >
                  {formatMoney(summary.outstanding_balance)}
                </div>
                <div className="fin-kpi-sub">Unpaid invoices</div>
              </div>
            </div>

            <div className="fin-kpi" style={{ marginTop: 24 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  flexWrap: "wrap",
                  gap: 12,
                }}
              >
                <div>
                  <div className="fin-kpi-label">Net revenue calculation</div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "var(--color-text)",
                      lineHeight: 1.8,
                      marginTop: 8,
                    }}
                  >
                    <div>
                      <strong>Gross income:</strong>{" "}
                      {formatMoney(summary.total_income)}
                    </div>
                    <div>
                      − <strong>Refunds:</strong>{" "}
                      {formatMoney(summary.total_refunds)}
                    </div>
                    <div
                      style={{
                        borderTop: "1px solid var(--color-border)",
                        paddingTop: 4,
                        marginTop: 4,
                      }}
                    >
                      = <strong>Net revenue:</strong>{" "}
                      {formatMoney(summary.net_revenue)}
                    </div>
                  </div>
                </div>
                <div>
                  <div className="fin-kpi-label">Outstanding invoices</div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "var(--color-text)",
                      lineHeight: 1.8,
                      marginTop: 8,
                    }}
                  >
                    <div>
                      <strong>Amount owed to you:</strong>
                    </div>
                    <div
                      style={{
                        fontSize: 28,
                        fontWeight: 700,
                        color:
                          summary.outstanding_balance > 0
                            ? "var(--color-danger)"
                            : "var(--color-success)",
                        marginTop: 4,
                      }}
                    >
                      {formatMoney(summary.outstanding_balance)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
