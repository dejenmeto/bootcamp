import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { certificateService } from "../../services/certificate.service.js";
import IssueCertificateModal from "./IssueCertificateModal.jsx";
import "./Certificates.css";

export default function CertificateList() {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const list = await certificateService.list({
        search: search || undefined,
        status: status || undefined,
        limit: 200,
      });
      setCertificates(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, status]);

  async function revoke(id, reason) {
    try {
      await certificateService.revoke(id, reason);
      setSuccess("Certificate revoked.");
      setRevokeTarget(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="cert-page">
      <div className="cert-container">
        <header className="cert-header">
          <div>
            <h1 className="cert-title">Certificates</h1>
            <p className="cert-subtitle">
              Certificates issued for completed programs.
            </p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link to="/certificates/templates" className="cert-btn">
              Templates
            </Link>
            <button
              className="cert-btn cert-btn--primary"
              onClick={() => setShowIssueModal(true)}
            >
              + Issue certificate
            </button>
          </div>
        </header>

        {error && <div className="cert-alert cert-alert--error">{error}</div>}
        {success && (
          <div className="cert-alert cert-alert--success">{success}</div>
        )}

        <div className="cert-filters">
          <div className="cert-filter-group">
            <label className="cert-filter-label">Search</label>
            <input
              className="form-input"
              type="search"
              placeholder="Certificate #, student name, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="cert-filter-group">
            <label className="cert-filter-label">Status</label>
            <select
              className="form-input"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="issued">Issued</option>
              <option value="revoked">Revoked</option>
              <option value="replaced">Replaced</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="cert-empty">Loading certificates…</div>
        ) : certificates.length === 0 ? (
          <div className="cert-empty">
            <h3>No certificates yet</h3>
            <p>
              Certificates are auto-issued when students complete all phases of
              a program. You can also manually issue one here.
            </p>
          </div>
        ) : (
          <div className="cert-table-wrap">
            <table className="cert-table">
              <thead>
                <tr>
                  <th>Certificate</th>
                  <th>Student</th>
                  <th>Program</th>
                  <th>Batch</th>
                  <th>Issued</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {certificates.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <div
                        style={{
                          fontFamily: "ui-monospace",
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                      >
                        {c.certificate_number}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                          fontFamily: "ui-monospace",
                        }}
                      >
                        {c.verification_code}
                      </div>
                    </td>
                    <td>
                      <div>
                        {c.first_name} {c.last_name}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--color-text-muted)",
                        }}
                      >
                        {c.user_email}
                      </div>
                    </td>
                    <td>{c.program_name}</td>
                    <td>{c.batch_name ?? "—"}</td>
                    <td style={{ fontSize: 12 }}>
                      {new Date(c.issued_at).toLocaleDateString()}
                    </td>
                    <td>
                      <span className={`cert-status cert-status--${c.status}`}>
                        {c.status}
                      </span>
                    </td>
                    <td>
                      <div
                        style={{ display: "flex", gap: 4, flexWrap: "wrap" }}
                      >
                        <button
                          type="button"
                          className="cert-btn cert-btn--sm"
                          onClick={async () => {
                            try {
                              await certificateService.downloadPdf(c.id);
                            } catch (err) {
                              alert(err.message);
                            }
                          }}
                        >
                          Download
                        </button>
                        {c.status === "issued" && (
                          <button
                            className="cert-btn cert-btn--sm cert-btn--danger"
                            onClick={() => setRevokeTarget(c)}
                          >
                            Revoke
                          </button>
                        )}
                        <button
                          type="button"
                          className="cert-btn cert-btn--sm cert-btn--danger"
                          title="Hard delete (dev only)"
                          onClick={async () => {
                            if (
                              !confirm(
                                `Permanently delete ${c.certificate_number}? This cannot be undone.`,
                              )
                            )
                              return;
                            try {
                              await certificateService.delete(c.id);
                              setSuccess("Certificate deleted.");
                              load();
                            } catch (err) {
                              setError(err.message);
                            }
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showIssueModal && (
        <IssueCertificateModal
          onClose={() => setShowIssueModal(false)}
          onSaved={() => {
            setShowIssueModal(false);
            setSuccess("Certificate issued.");
            load();
          }}
        />
      )}

      {revokeTarget && (
        <RevokeModal
          certificate={revokeTarget}
          onClose={() => setRevokeTarget(null)}
          onConfirm={(reason) => revoke(revokeTarget.id, reason)}
        />
      )}
    </div>
  );
}

function RevokeModal({ certificate, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await onConfirm(reason);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pmodal-backdrop" onClick={onClose}>
      <div className="pmodal-card" onClick={(e) => e.stopPropagation()}>
        <div className="pmodal-header">
          <h2 className="pmodal-title">Revoke certificate</h2>
          <button className="pmodal-close" onClick={onClose}>
            ×
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="pmodal-body">
            <div
              style={{
                padding: 12,
                background: "var(--color-danger-soft)",
                color: "var(--color-danger)",
                borderRadius: 6,
                marginBottom: 12,
                fontSize: 13,
              }}
            >
              Revoking <strong>{certificate.certificate_number}</strong> means
              it will no longer be verified.
            </div>
            <div className="fin-form-field">
              <label className="form-label">Reason *</label>
              <textarea
                className="form-input"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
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
              disabled={saving || !reason.trim()}
            >
              {saving ? "Revoking…" : "Revoke"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
