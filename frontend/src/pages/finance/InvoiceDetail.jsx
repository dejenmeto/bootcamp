import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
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

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await financeService.getInvoice(id);
      setInvoice(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function voidInvoice() {
    const reason = prompt("Reason for voiding this invoice?");
    if (!reason) return;
    try {
      await financeService.voidInvoice(id, reason);
      setSuccess("Invoice voided.");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <div className="fin-page">
        <div className="fin-container">
          <div className="fin-empty">Loading invoice…</div>
        </div>
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="fin-page">
        <div className="fin-container">
          <Link to="/finance/invoices" className="fin-back">
            ← Invoices
          </Link>
          <div className="fin-alert fin-alert--error">
            {error ?? "Invoice not found"}
          </div>
        </div>
      </div>
    );
  }

  const outstanding =
    Number(invoice.total_amount) - Number(invoice.amount_paid);
  const canVoid =
    !["paid", "voided", "refunded"].includes(invoice.status) &&
    Number(invoice.amount_paid) === 0;

  return (
    <div className="fin-page">
      <div className="fin-container" style={{ maxWidth: 900 }}>
        <Link to="/finance/invoices" className="fin-back">
          ← Invoices
        </Link>

        {error && <div className="fin-alert fin-alert--error">{error}</div>}
        {success && (
          <div className="fin-alert fin-alert--success">{success}</div>
        )}

        <div className="fin-invoice-header">
          <div className="fin-invoice-top">
            <div>
              <div className="fin-invoice-number">{invoice.invoice_number}</div>
              <div className="fin-invoice-meta">
                <span className={`fin-status fin-status--${invoice.status}`}>
                  {invoice.status.replace("_", " ")}
                </span>
                {" · "}
                Issued {new Date(invoice.issue_date).toLocaleDateString()}
                {invoice.due_date &&
                  ` · Due ${new Date(invoice.due_date).toLocaleDateString()}`}
              </div>
            </div>
            <div className="fin-invoice-amount">
              <div className="fin-invoice-amount-label">Total</div>
              <div className="fin-invoice-amount-value">
                {formatMoney(invoice.total_amount, invoice.currency)}
              </div>
            </div>
          </div>

          <div className="fin-invoice-grid">
            <div className="fin-invoice-field">
              <div className="fin-invoice-field-label">Student</div>
              <div className="fin-invoice-field-value">
                {invoice.first_name} {invoice.last_name}
                <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  {invoice.user_email}
                </div>
              </div>
            </div>
            <div className="fin-invoice-field">
              <div className="fin-invoice-field-label">Program</div>
              <div className="fin-invoice-field-value">
                {invoice.program_name ?? "—"}
              </div>
            </div>
            <div className="fin-invoice-field">
              <div className="fin-invoice-field-label">Batch</div>
              <div className="fin-invoice-field-value">
                {invoice.batch_name ?? "—"}
              </div>
            </div>
            <div className="fin-invoice-field">
              <div className="fin-invoice-field-label">Currency</div>
              <div className="fin-invoice-field-value">{invoice.currency}</div>
            </div>
          </div>

          {invoice.notes && (
            <div
              style={{
                marginTop: 16,
                padding: 12,
                background: "var(--color-bg)",
                borderRadius: 4,
                fontSize: 13,
              }}
            >
              {invoice.notes}
            </div>
          )}
        </div>

        <div className="fin-line-items">
          <div className="fin-line-items-header">Line items</div>
          <table className="fin-table">
            <thead>
              <tr>
                <th>Description</th>
                <th className="num">Qty</th>
                <th className="num">Unit price</th>
                <th className="num">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.items?.map((it) => (
                <tr key={it.id}>
                  <td>{it.description}</td>
                  <td className="num">{it.quantity}</td>
                  <td className="num">
                    {formatMoney(it.unit_price, invoice.currency)}
                  </td>
                  <td className="num">
                    {formatMoney(it.line_total, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="fin-totals">
          <div className="fin-total-row">
            <span>Subtotal</span>
            <span>{formatMoney(invoice.subtotal, invoice.currency)}</span>
          </div>
          {Number(invoice.discount_amount) > 0 && (
            <div className="fin-total-row">
              <span>Discount</span>
              <span>
                − {formatMoney(invoice.discount_amount, invoice.currency)}
              </span>
            </div>
          )}
          {Number(invoice.tax_amount) > 0 && (
            <div className="fin-total-row">
              <span>Tax</span>
              <span>{formatMoney(invoice.tax_amount, invoice.currency)}</span>
            </div>
          )}
          <div className="fin-total-row fin-total-row--grand">
            <span>Total</span>
            <span>{formatMoney(invoice.total_amount, invoice.currency)}</span>
          </div>
          <div className="fin-total-row fin-total-row--paid">
            <span>Paid</span>
            <span>{formatMoney(invoice.amount_paid, invoice.currency)}</span>
          </div>
          {outstanding > 0 && (
            <div className="fin-total-row fin-total-row--outstanding">
              <span>Outstanding</span>
              <span>{formatMoney(outstanding, invoice.currency)}</span>
            </div>
          )}
        </div>

        {/* Payments */}
        {invoice.allocations?.length > 0 && (
          <>
            <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>
              Payment history
            </h2>
            <div className="fin-table-wrap" style={{ marginBottom: 24 }}>
              <table className="fin-table">
                <thead>
                  <tr>
                    <th>Payment ref</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th className="num">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.allocations.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontFamily: "ui-monospace", fontSize: 12 }}>
                        {a.payment_reference}
                      </td>
                      <td style={{ textTransform: "capitalize", fontSize: 12 }}>
                        {a.payment_method?.replace("_", " ")}
                      </td>
                      <td style={{ fontSize: 12 }}>
                        {new Date(a.payment_date).toLocaleDateString()}
                      </td>
                      <td className="num">
                        {formatMoney(a.allocated_amount, invoice.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link to="/finance/payments" className="fin-btn fin-btn--primary">
            Record payment
          </Link>
          {canVoid && (
            <button className="fin-btn fin-btn--danger" onClick={voidInvoice}>
              Void invoice
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
