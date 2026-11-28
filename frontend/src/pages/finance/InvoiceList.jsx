import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { financeService } from "../../services/finance.service.js";
import CreateInvoiceModal from "./CreateInvoiceModal.jsx";
import "./Finance.css";

const STATUS_OPTIONS = [
  "",
  "issued",
  "partially_paid",
  "paid",
  "overdue",
  "voided",
  "refunded",
];

function formatMoney(amount, currency = "ETB") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount ?? 0));
}

export default function InvoiceList() {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await financeService.listInvoices({
        search: search || undefined,
        status: status || undefined,
        limit: 200,
      });
      setInvoices(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  return (
    <div className="fin-page">
      <div className="fin-container">
        <Link to="/finance" className="fin-back">
          ← Finance
        </Link>

        <header className="fin-header">
          <div>
            <h1 className="fin-title">Invoices</h1>
            <p className="fin-subtitle">
              All invoices issued for your programs.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              className="fin-btn fin-btn--primary"
              onClick={() => {
                setShowCreateModal(true);
                setSuccess(null);
              }}
            >
              + Create invoice
            </button>
            <button
              className="fin-btn"
              onClick={() => navigate("/finance/payments")}
            >
              Record payment
            </button>
          </div>
        </header>

        {/* SUCCESS + ERROR alerts — after the header, before filters */}
        {success && (
          <div className="fin-alert fin-alert--success">{success}</div>
        )}
        {error && <div className="fin-alert fin-alert--error">{error}</div>}

        <div className="fin-filters">
          <div className="fin-filter-group">
            <label className="fin-filter-label">Search</label>
            <input
              className="form-input"
              type="search"
              placeholder="Invoice #, student name, email…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <div className="fin-filter-group">
            <label className="fin-filter-label">Status</label>
            <select
              className="form-input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s || "all"} value={s}>
                  {s ? s.replace("_", " ") : "All statuses"}
                </option>
              ))}
            </select>
          </div>
          <div />
        </div>

        {loading ? (
          <div className="fin-empty">Loading invoices…</div>
        ) : invoices.length === 0 ? (
          <div className="fin-empty">No invoices match your filters.</div>
        ) : (
          <div className="fin-table-wrap">
            <table className="fin-table fin-table-clickable">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Student</th>
                  <th>Program</th>
                  <th>Batch</th>
                  <th className="num">Total</th>
                  <th className="num">Paid</th>
                  <th className="num">Due</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const outstanding =
                    Number(inv.total_amount) - Number(inv.amount_paid);
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => navigate(`/finance/invoices/${inv.id}`)}
                    >
                      <td>
                        <div
                          style={{
                            fontFamily: "ui-monospace",
                            fontSize: 12,
                            fontWeight: 500,
                          }}
                        >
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
                        <div>
                          {inv.first_name} {inv.last_name}
                        </div>
                        <div
                          style={{
                            fontSize: 11,
                            color: "var(--color-text-muted)",
                          }}
                        >
                          {inv.user_email}
                        </div>
                      </td>
                      <td>{inv.program_name ?? "—"}</td>
                      <td>{inv.batch_name ?? "—"}</td>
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
                            outstanding > 0 ? "var(--color-danger)" : "inherit",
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
        )}
      </div>

      {showCreateModal && (
        <CreateInvoiceModal
          onClose={() => setShowCreateModal(false)}
          onSaved={() => {
            setShowCreateModal(false);
            setSuccess("Invoice created.");
            load();
          }}
        />
      )}
    </div>
  );
}
